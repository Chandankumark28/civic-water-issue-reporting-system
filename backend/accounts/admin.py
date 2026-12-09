from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ("username", "email", "full_name", "role", "ward", "is_active", "date_joined")
    list_filter = ("role", "is_active", "is_superuser")
    search_fields = ("username", "email", "first_name", "last_name", "ward")
    fieldsets = UserAdmin.fieldsets + (("Civic profile", {"fields": ("role", "phone", "ward")}),)
