from django.contrib.auth.backends import ModelBackend
from django.db.models import Q
from .models import User


class UsernameOrEmailBackend(ModelBackend):
    def authenticate(self, request, username=None, password=None, **kwargs): # using **kwargs because we might add more stuff to this
        if username is None or password is None:
            return None
        try:
            # matching is not case-sensitive
            # theoretically this shouldn't matter since all usernames should be lowercase
            user = User.objects.get(Q(username__iexact=username) | Q(email__iexact=username))
        except User.DoesNotExist:
            return None
        except User.MultipleObjectsReturned:
            return None

        # Use django password functionality
        if user.check_password(password) and self.user_can_authenticate(user):
            return user

        return None