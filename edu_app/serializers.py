from rest_framework import serializers
from .models import Subject, Chapter, TransactionReceipt, Question

class QuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Question
        fields = ['id', 'text', 'option_a', 'option_b', 'option_c', 'option_d']

class ChapterSerializer(serializers.ModelSerializer):
    locked = serializers.SerializerMethodField()

    class Meta:
        model = Chapter
        fields = ['id', 'title', 'order_number', 'video_url', 'notes_file', 'content', 'locked']

    def get_locked(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return True
        if obj.order_number == 1:
            return False
        if request.user.is_vip:
            return False
        # Check if there is an approved transaction receipt
        return not TransactionReceipt.objects.filter(user=request.user, approval_status='APPROVED').exists()

    def to_representation(self, instance):
        # Override to obfuscate content, video_url, and notes_file if locked
        representation = super().to_representation(instance)
        if representation['locked']:
            representation['content'] = "This chapter is locked. Please unlock to read the lesson."
            representation['video_url'] = None
            representation['notes_file'] = None
        return representation

class SubjectSerializer(serializers.ModelSerializer):
    chapters = ChapterSerializer(many=True, read_only=True)

    class Meta:
        model = Subject
        fields = ['id', 'title', 'description', 'chapters']

class TransactionReceiptSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = TransactionReceipt
        fields = ['id', 'username', 'amount', 'reference_number', 'screenshot', 'approval_status', 'created_at', 'is_telegram', 'telegram_handle']
        read_only_fields = ['id', 'approval_status', 'created_at']

class AdminChapterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Chapter
        fields = ['id', 'subject', 'title', 'order_number', 'video_url', 'notes_file', 'content']

class AdminQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Question
        fields = ['id', 'chapter', 'text', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_answer', 'explanation']

