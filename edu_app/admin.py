from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser, Subject, Chapter, Question, UserProgress, Badge, QuizAttempt

class CustomUserAdmin(UserAdmin):
    model = CustomUser
    list_display = ['username', 'email', 'first_name', 'last_name', 'school_name', 'is_vip', 'is_staff']
    list_filter = ['is_vip', 'is_staff', 'is_superuser']
    fieldsets = UserAdmin.fieldsets + (
        ('TutorCross Onboarding & Status', {'fields': ('age', 'school_name', 'is_vip')}),
    )
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('TutorCross Onboarding & Status', {'fields': ('age', 'school_name', 'is_vip')}),
    )

class SubjectAdmin(admin.ModelAdmin):
    list_display = ['title', 'description_short']
    search_fields = ['title']

    def description_short(self, obj):
        return obj.description[:100] + '...' if len(obj.description) > 100 else obj.description
    description_short.short_description = 'Description'

class ChapterAdmin(admin.ModelAdmin):
    list_display = ['title', 'subject', 'order_number', 'video_url', 'notes_file']
    list_filter = ['subject']
    search_fields = ['title', 'subject__title']
    ordering = ['subject', 'order_number']

class QuestionAdmin(admin.ModelAdmin):
    list_display = ['id', 'text_short', 'chapter', 'correct_answer']
    list_filter = ['correct_answer', 'chapter__subject']
    search_fields = ['text', 'chapter__title']

    def text_short(self, obj):
        return obj.text[:80] + '...' if len(obj.text) > 80 else obj.text
    text_short.short_description = 'Question Text'

class UserProgressAdmin(admin.ModelAdmin):
    list_display = ['user', 'xp_points', 'level']
    list_filter = ['level']
    search_fields = ['user__username', 'user__email']
    filter_horizontal = ['completed_chapters', 'unlocked_badges']

class BadgeAdmin(admin.ModelAdmin):
    list_display = ['name', 'criteria_xp', 'icon']
    search_fields = ['name']

class QuizAttemptAdmin(admin.ModelAdmin):
    list_display = ['user', 'chapter', 'score', 'total_questions', 'percentage', 'completed_at']
    list_filter = ['completed_at', 'chapter__subject']
    search_fields = ['user__username', 'chapter__title']

from django.utils.html import format_html
from .models import TransactionReceipt

class TransactionReceiptAdmin(admin.ModelAdmin):
    list_display = ['user', 'amount', 'reference_number', 'approval_status', 'screenshot_link', 'created_at']
    list_filter = ['approval_status', 'created_at']
    search_fields = ['user__username', 'user__email', 'reference_number']
    readonly_fields = ['created_at', 'updated_at']
    actions = ['approve_receipts', 'reject_receipts']

    def screenshot_link(self, obj):
        if obj.screenshot:
            return format_html('<a href="{}" target="_blank">View File</a>', obj.screenshot.url)
        return "No Screenshot"
    screenshot_link.short_description = "Screenshot"

    def approve_receipts(self, request, queryset):
        count = 0
        for req in queryset:
            req.approval_status = 'APPROVED'
            req.save()
            count += 1
        self.message_user(request, f"{count} transaction receipt(s) approved and users upgraded to VIP.")
    approve_receipts.short_description = "Approve selected transaction receipts (Grant VIP)"

    def reject_receipts(self, request, queryset):
        queryset.update(approval_status='REJECTED')
        self.message_user(request, f"{queryset.count()} transaction receipt(s) marked as rejected.")
    reject_receipts.short_description = "Reject selected transaction receipts"

# Register models to the admin site
admin.site.register(CustomUser, CustomUserAdmin)
admin.site.register(Subject, SubjectAdmin)
admin.site.register(Chapter, ChapterAdmin)
admin.site.register(Question, QuestionAdmin)
admin.site.register(UserProgress, UserProgressAdmin)
admin.site.register(Badge, BadgeAdmin)
admin.site.register(QuizAttempt, QuizAttemptAdmin)
admin.site.register(TransactionReceipt, TransactionReceiptAdmin)

