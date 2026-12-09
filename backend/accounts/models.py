from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        CITIZEN = "citizen", "Citizen"
        OFFICER = "officer", "Field Officer"
        ADMIN = "admin", "Administrator"

    email = models.EmailField(unique=True)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.CITIZEN, db_index=True)
    phone = models.CharField(max_length=15, blank=True)
    ward = models.CharField(max_length=80, blank=True)

    @property
    def is_staff_member(self) -> bool:
        return self.is_superuser or self.role in (self.Role.OFFICER, self.Role.ADMIN)

    @property
    def full_name(self) -> str:
        name = f"{self.first_name} {self.last_name}".strip()
        return name or self.username

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"
