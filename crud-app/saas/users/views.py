import json
from django.http import JsonResponse
from django.contrib.auth import authenticate, login
from django.views.decorators.csrf import ensure_csrf_cookie
from django.contrib.auth import logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.core.validators import validate_email
from django.contrib.auth import get_user_model
from django.core import signing
from django.views.decorators.http import require_POST

@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({"message": "CSRF cookie set"})


def current_user(request):
    if not request.user.is_authenticated:
        return JsonResponse({"authenticated": False},status=401)

    user = request.user

    return JsonResponse({
        "authenticated": True,
        "api_token": issue_api_token(user),
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "level": user.level,
            "profile": {
                "first_name": user.profile.first_name,
                "last_name": user.profile.last_name,
                "bio": user.profile.bio,
                "profile_picture": user.profile.profile_picture,
            }
        }
    })

@require_POST
def login_view(request):
    try:
        data = json.loads(request.body)
        username = data.get("username", "").strip()
        password = data.get("password", "")

    except (json.JSONDecodeError, AttributeError):
        return JsonResponse({"error": "Invalid request data"}, status=400)

    if not username or not password:
        return JsonResponse({"error": "Username/email and password are required"}, status=400)

    user = authenticate(request, username=username, password=password)

    if user is None:
        return JsonResponse({"error": "Invalid username/email or password"}, status=401)

    login(request, user)

    return JsonResponse({
        "message": "Login successful",
        "api_token": issue_api_token(user),
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "level":user.level
        }
    })

@require_POST
def logout_view(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "You are not logged in"},status=401)
    logout(request)
    return JsonResponse({"message": "Logout successful"})

@require_POST
def register_view(request):
    try:
        data = json.loads(request.body)

        if not isinstance(data, dict):
            return JsonResponse({"error": "Invalid request data"}, status=400)

        username = data.get("username", "")
        email = data.get("email", "")
        password = data.get("password", "")
        confirm_password = data.get("confirm_password", "")

        if not all(isinstance(value, str) for value in [username, email, password, confirm_password]):
            return JsonResponse({"error": "All fields must contain valid text"},status=400)

        username = username.strip()
        email = email.strip()

    except (json.JSONDecodeError, AttributeError):
        return JsonResponse({"error": "Invalid request data"}, status=400)

    # Validate user input before writing to db
    # Make user input to all fields
    if not username or not email or not password or not confirm_password:
        return JsonResponse({"error": "All fields are required"},status=400)

    if len(username) > 150 or len(email) > 254:
        return JsonResponse({"error": "Username or email is too long"},status=400)

    try:
        validate_email(email)
    except ValidationError:
        return JsonResponse({"error": "Please provide a valid email address"}, status=400)

    if password != confirm_password:
        return JsonResponse({"error": "Passwords do not match"}, status=400)

    User = get_user_model() # get user model

    if User.objects.filter(username__iexact=username).exists():
        return JsonResponse({"error": "Username is already taken"},status=409)

    if User.objects.filter(email__iexact=email).exists():
        return JsonResponse({"error": "Email is already registered"}, status=409)
    # this might be a security risk but eh

    # use password validators here
    candidate = User(username=username, email=email)

    try:
        validate_password(password, user=candidate)
    except ValidationError as error:
        return JsonResponse({"error": list(error.messages)}, status=400)

    try:
        # atomic so that partial accounts can't be created
        with transaction.atomic():
            user = User.objects.create_user(username=username, email=email, password=password)

    except IntegrityError:
        return JsonResponse(
            {"error": "Username or email is already registered"}, status=409)

    # Registering also starts a session so the user can continue directly to the dashboard.
    login(request, user)

    return JsonResponse({
        "message": "Account created successfully",
        "api_token": issue_api_token(user),
        "authenticated": True,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "level": user.level
        }
    }, status=201)

def issue_api_token(user):
    return signing.dumps({"user_id": user.pk}, salt="crud-app.fastapi-products", compress=True)


@require_POST
def change_subscription(request):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)

    try:
        data = json.loads(request.body)
        level = data.get("level") if isinstance(data, dict) else None
        if isinstance(level, bool):
            raise ValueError
        level = int(level)
    except (json.JSONDecodeError, AttributeError, TypeError, ValueError):
        return JsonResponse({"error": "Choose a valid subscription level"}, status=400)
    if level not in {1, 2, 3, 4}:
        return JsonResponse({"error": "Choose a valid subscription level"}, status=400)

    request.user.level = level
    request.user.save(update_fields=["level"])
    return JsonResponse({
        "message": "Subscription updated",
        "api_token": issue_api_token(request.user),
        "user": {
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "level": request.user.level,
        },
    })
