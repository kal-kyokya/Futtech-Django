from django.urls import path
from . import views

urlpatterns = [
    path("conversation", views.conversation, name="ndoto-conversation"),
    path(
        "analyze",
        views.analyze,
        name="ndoto-ai-analyze"
    ),
]
