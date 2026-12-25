"""
Fast, isolated settings for Ndoto's deterministic test suite.
"""
from .dev import *

PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
MIGRATION_MODULES = {
    app.split('.apps.')[0].split('.')[-1]: None for app in INSTALLED_APPS
}
