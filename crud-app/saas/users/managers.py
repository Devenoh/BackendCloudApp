from django.contrib.auth.base_user import BaseUserManager
class UserManager(BaseUserManager):
    def create_user(self, username, email, password=None, level=1):
        if not username:
            raise ValueError("A username is required")
        if not email:
            raise ValueError("An email address is required")
        user = self.model(username=username, email=email, level=level)
        user.set_password(password)
        user.save(using=self._db)
        return user
