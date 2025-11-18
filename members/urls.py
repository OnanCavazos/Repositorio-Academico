from django.urls import path
from django.conf import settings
from django.conf.urls.static import static
from . import views

urlpatterns = [
    path('', views.members, name='members'),
    path('login/', views.login_view, name='login'),
    path('registro/', views.registro_view, name='registro'),
    path('logout/', views.logout_view, name='logout'),
    path('gestion-cuenta/', views.gestion_cuenta, name='gestion_cuenta'),
    path('admin-panel/', views.admin_panel, name='admin_panel'),
    path('edit-file/<int:file_id>/', views.edit_file, name='edit_file'),
    path('delete-file/<int:file_id>/', views.delete_file, name='delete_file'),  # ← Esta línea debe estar así
    path('subir/', views.subir, name='subir'),
    path('archivos/', views.archivos, name='archivos'),
    path('contacto/', views.contacto, name='contacto'),
    path('api/files/', views.list_files, name='list_files'),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
