import logging

from asgiref.sync import async_to_sync
from rest_framework import serializers, status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle

from .ndoto import respond
from .orchestrator import NdotoOrchestrator, WorkflowError

logger = logging.getLogger(__name__)

class AnalyzeRequestSerializer(serializers.Serializer):
    query = serializers.CharField(trim_whitespace=True,
                                  min_length=8,
                                  max_length=1000)


@api_view(["GET"])
@permission_classes([AllowAny])
def healthz(request):
    return Response({
        "status": "ok",
        "service": "ndoto-ai"
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def analyze(request):
    serializer = AnalyzeRequestSerializer(data=request.data)
    if not serializer.is_valid():
        return Response(
            {
                "status": "invalid_request",
                "errors": serializer.errors,
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        return Response(NdotoOrchestrator().analyze(serializer.validated_data["query"]))
    except WorkflowError as exc:
        logger.warning("Ndoto workflow unavailable: %s", exc)
        return Response(
            {
                "status": "unavailable",
                "detail": "The analysis service could not complete safely. Please try again.",
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )


class ConversationMessage(serializers.Serializer):
    role = serializers.ChoiceField(choices=("user", "assistant"))
    content = serializers.CharField(max_length=12000)


class ConversationRequest(serializers.Serializer):
    mode = serializers.ChoiceField(choices=("chat", "research"))
    messages = ConversationMessage(many=True, allow_empty=False, max_length=9)

    def validate_messages(self, messages):
        for index, message in enumerate(messages):
            expected = "assistant" if index % 2 else "user"
            if message["role"] != expected:
                raise serializers.ValidationError("Messages must alternate, starting with the user.")
            if expected == "user" and len(message["content"]) > 2000:
                raise serializers.ValidationError("Questions are limited to 2,000 characters.")
        if messages[-1]["role"] != "user":
            raise serializers.ValidationError("End the conversation with a question.")
        return messages


class ConversationThrottle(UserRateThrottle):
    rate = "6/min"
    scope = "ndoto-conversation"


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([ConversationThrottle])
def conversation(request):
    serializer = ConversationRequest(data=request.data)
    serializer.is_valid(raise_exception=True)
    try:
        return Response(async_to_sync(respond)(**serializer.validated_data))
    except Exception as exc:
        logger.warning("Ndoto conversation failed (%s)", type(exc).__name__)
        return Response(
            {"detail": "Ndoto couldn't complete this request. Please try again later."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
