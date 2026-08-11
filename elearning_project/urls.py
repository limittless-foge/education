from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.db import connections
from django.db.utils import OperationalError
from django.http import JsonResponse, HttpResponse

def health_check(request):
    db_conn = connections['default']
    try:
        db_conn.cursor()
    except OperationalError:
        return JsonResponse({'status': 'unhealthy', 'database': 'unavailable'}, status=503)
    
    return JsonResponse({'status': 'healthy', 'database': 'available'}, status=200)

def custom_handler404(request, exception=None):
    html = """
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Page Not Found - TutorCross</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;800&display=swap" rel="stylesheet">
        <style>
            body { font-family: 'Outfit', sans-serif; }
        </style>
    </head>
    <body class="bg-[#0a0b10] text-[#f3f4f6] min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.08),transparent_50%)]"></div>
        <div class="relative max-w-md w-full text-center space-y-6 bg-black/40 border border-white/5 p-10 rounded-3xl backdrop-blur-xl shadow-2xl">
            <span class="text-xs font-extrabold uppercase tracking-widest text-indigo-400">Error 404</span>
            <h1 class="text-4xl font-black text-white tracking-tight">Lost in Space?</h1>
            <p class="text-sm text-gray-400">The syllabus topic or page you are looking for has been moved or doesn't exist.</p>
            <div class="pt-4">
                <a href="/" class="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 hover:opacity-95 transition-all">
                    Return to Dashboard
                </a>
            </div>
        </div>
    </body>
    </html>
    """
    return HttpResponse(html, status=404)

def custom_handler500(request):
    html = """
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Server Error - TutorCross</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;800&display=swap" rel="stylesheet">
        <style>
            body { font-family: 'Outfit', sans-serif; }
        </style>
    </head>
    <body class="bg-[#0a0b10] text-[#f3f4f6] min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(239,68,68,0.08),transparent_50%)]"></div>
        <div class="relative max-w-md w-full text-center space-y-6 bg-black/40 border border-white/5 p-10 rounded-3xl backdrop-blur-xl shadow-2xl">
            <span class="text-xs font-extrabold uppercase tracking-widest text-red-400">Error 500</span>
            <h1 class="text-4xl font-black text-white tracking-tight">System Outage</h1>
            <p class="text-sm text-gray-400">Our AI tutors and systems encountered an unexpected error. We are investigating.</p>
            <div class="pt-4">
                <a href="/" class="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-bold text-sm hover:bg-white/10 transition-all">
                    Retry Request
                </a>
            </div>
        </div>
    </body>
    </html>
    """
    return HttpResponse(html, status=500)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('authentication.urls')),
    path('health/', health_check, name='health_check'),
    path('', include('edu_app.urls')),
]

# Serve media files (uploaded payment screenshots, notes, etc.) in all environments.
# In true production with a CDN (e.g. AWS S3), replace this with a cloud storage backend.
# For Render without object storage, this ensures /media/ URLs resolve correctly.
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)


handler404 = 'elearning_project.urls.custom_handler404'
handler500 = 'elearning_project.urls.custom_handler500'

