from django.urls import path
from django.views.generic.base import RedirectView
from .views import (
    user_login_view, register_view, dashboard_view, subject_detail_view, 
    chapter_lesson_view, chapter_quiz_view, leaderboard_view, profile_view, 
    user_logout_view, submit_payment_view, chapter_detail_view,
    SubjectListAPIView, SubjectDetailAPIView, ChapterDetailAPIView,
    TransactionReceiptSubmitAPIView, TransactionReceiptStatusAPIView, UserProfileAPIView,
    ReceiptUploadView, ChapterQuizAPIView, ExamDiagnosticView, SocraticChatView,
    AdminReceiptListAPIView, AdminReceiptApproveAPIView, AdminReceiptRejectAPIView,
    AdminSubjectCreateAPIView, AdminChapterCreateAPIView, AdminQuestionCreateAPIView,
    AdminGenerateExplanationAPIView, health_check_view,
    AdminReferralAnalyticsAPIView, AdminDemographicsAnalyticsAPIView, AdminSimulateTelegramPaymentAPIView,
    ProductionMetricsAPIView, ReferralClickAPIView, AdminDashboardAPIView
)

urlpatterns = [
    path('', RedirectView.as_view(pattern_name='login', permanent=False)),
    path('login/', user_login_view, name='login'),
    path('register/', register_view, name='register'),
    path('logout/', user_logout_view, name='logout'),
    path('dashboard/', dashboard_view, name='dashboard'),
    path('subject/<int:subject_id>/', subject_detail_view, name='subject_detail'),
    path('chapter/<int:chapter_id>/lesson/', chapter_lesson_view, name='chapter_lesson'),
    path('chapter/<int:chapter_id>/detail/', chapter_detail_view, name='chapter_detail'),
    path('chapter/<int:chapter_id>/quiz/', chapter_quiz_view, name='chapter_quiz'),
    path('leaderboard/', leaderboard_view, name='leaderboard'),
    path('profile/', profile_view, name='profile'),
    path('health/', health_check_view, name='health_check'),
    
    # Template-based payment request form submit
    path('payment/submit/', submit_payment_view, name='submit_payment'),
    
    # REST API endpoints for React frontend
    path('api/subjects/', SubjectListAPIView.as_view(), name='api_subjects_list'),
    path('api/subjects/<int:pk>/', SubjectDetailAPIView.as_view(), name='api_subject_detail'),
    path('api/chapters/<int:pk>/', ChapterDetailAPIView.as_view(), name='api_chapter_detail'),
    path('api/chapters/<int:chapter_id>/quiz/', ChapterQuizAPIView.as_view(), name='api_chapter_quiz'),
    path('api/transaction/submit/', TransactionReceiptSubmitAPIView.as_view(), name='api_transaction_submit'),
    path('api/transaction/upload/', ReceiptUploadView.as_view(), name='api_receipt_upload'),
    path('api/transaction/status/', TransactionReceiptStatusAPIView.as_view(), name='api_transaction_status'),
    path('api/profile/', UserProfileAPIView.as_view(), name='api_user_profile'),
    path('api/ai/diagnostic/', ExamDiagnosticView.as_view(), name='api_ai_diagnostic'),
    path('api/ai/socratic-chat/', SocraticChatView.as_view(), name='api_ai_socratic_chat'),
    
    # Admin Panel views
    path('api/admin/receipts/', AdminReceiptListAPIView.as_view(), name='api_admin_receipts'),
    path('api/admin/receipts/<int:pk>/approve/', AdminReceiptApproveAPIView.as_view(), name='api_admin_approve_receipt'),
    path('api/admin/receipts/<int:pk>/reject/', AdminReceiptRejectAPIView.as_view(), name='api_admin_reject_receipt'),
    path('api/admin/subjects/', AdminSubjectCreateAPIView.as_view(), name='api_admin_create_subject'),
    path('api/admin/chapters/', AdminChapterCreateAPIView.as_view(), name='api_admin_create_chapter'),
    path('api/admin/questions/', AdminQuestionCreateAPIView.as_view(), name='api_admin_create_question'),
    path('api/admin/generate-explanation/', AdminGenerateExplanationAPIView.as_view(), name='api_admin_generate_explanation'),
    path('api/admin/referral-analytics/', AdminReferralAnalyticsAPIView.as_view(), name='api_admin_referral_analytics'),
    path('api/admin/demographics-analytics/', AdminDemographicsAnalyticsAPIView.as_view(), name='api_admin_demographics_analytics'),
    path('api/admin/simulate-telegram-payment/', AdminSimulateTelegramPaymentAPIView.as_view(), name='api_admin_simulate_telegram_payment'),
    path('api/admin/dashboard/', AdminDashboardAPIView.as_view(), name='api_admin_dashboard'),
    
    # Production / Partner Dashboard paths
    path('api/production/metrics/', ProductionMetricsAPIView.as_view(), name='api_production_metrics'),
    path('api/referral/click/', ReferralClickAPIView.as_view(), name='api_referral_click'),
]






