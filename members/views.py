from django.shortcuts import render, redirect, get_object_or_404
from django.http import JsonResponse
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.contrib.auth import update_session_auth_hash
from django.contrib import messages
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from .models import File
from datetime import datetime
from django.contrib import messages
from django.shortcuts import get_object_or_404
import os
import json


def members(request):
    if request.user.is_authenticated:
        return redirect('admin_panel')
    return login_view(request)

# Vista de login
def login_view(request):
    if request.user.is_authenticated:
        return redirect('admin_panel')
        
    if request.method == 'POST':
        username = request.POST['username']
        password = request.POST['password']
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            next_url = request.GET.get('next', 'admin_panel')
            return redirect(next_url)
        else:
            return render(request, 'index.html', {'error': 'Usuario o contraseña incorrectos'})
    return render(request, 'index.html')

# Vista de registro de nuevos usuarios
def registro_view(request):
    if request.user.is_authenticated:
        return redirect('admin_panel')
        
    if request.method == 'POST':
        username = request.POST['username']
        email = request.POST['email']
        password1 = request.POST['password1']
        password2 = request.POST['password2']
        nombre = request.POST.get('first_name', '')
        apellido = request.POST.get('last_name', '')
        
        # Validaciones
        errores = []
        
        # Verificar que las contraseñas coincidan
        if password1 != password2:
            errores.append('Las contraseñas no coinciden')
        
        # Verificar longitud de contraseña
        if len(password1) < 8:
            errores.append('La contraseña debe tener al menos 8 caracteres')
        
        # Verificar si el usuario ya existe
        if User.objects.filter(username=username).exists():
            errores.append('Este nombre de usuario ya está en uso')
        
        # Verificar si el email ya existe
        if User.objects.filter(email=email).exists():
            errores.append('Este correo electrónico ya está registrado')
        
        # Validar formato de email
        try:
            validate_email(email)
        except ValidationError:
            errores.append('Ingresa un correo electrónico válido')
        
        # Validar longitud de username
        if len(username) < 3:
            errores.append('El nombre de usuario debe tener al menos 3 caracteres')
        
        # Si no hay errores, crear el usuario
        if not errores:
            try:
                user = User.objects.create_user(
                    username=username,
                    email=email,
                    password=password1,
                    first_name=nombre,
                    last_name=apellido
                )
                user.save()
                
                # Autenticar y loguear al usuario automáticamente
                user = authenticate(request, username=username, password=password1)
                if user is not None:
                    login(request, user)
                    messages.success(request, f'¡Bienvenido {username}! Tu cuenta ha sido creada exitosamente.')
                    return redirect('admin_panel')
                
            except Exception as e:
                errores.append('Error al crear la cuenta. Intenta nuevamente.')
        
        # Si hay errores, mostrarlos
        return render(request, 'registro.html', {'errores': errores, 'form_data': request.POST})
    
    return render(request, 'registro.html')

# Vista de logout
def logout_view(request):
    logout(request)
    messages.info(request, 'Has cerrado sesión correctamente.')
    return redirect('members')

# Gestión de cuenta - Cambiar contraseña y datos
@login_required
def gestion_cuenta(request):
    if request.method == 'POST':
        # Cambiar contraseña
        if 'cambiar_password' in request.POST:
            old_password = request.POST['old_password']
            new_password1 = request.POST['new_password1']
            new_password2 = request.POST['new_password2']
            
            if request.user.check_password(old_password):
                if new_password1 == new_password2:
                    if len(new_password1) >= 8:
                        request.user.set_password(new_password1)
                        request.user.save()
                        update_session_auth_hash(request, request.user)
                        messages.success(request, 'Contraseña cambiada exitosamente')
                    else:
                        messages.error(request, 'La nueva contraseña debe tener al menos 8 caracteres')
                else:
                    messages.error(request, 'Las nuevas contraseñas no coinciden')
            else:
                messages.error(request, 'La contraseña actual es incorrecta')
        
        # Cambiar username
        elif 'cambiar_username' in request.POST:
            new_username = request.POST['new_username']
            if new_username != request.user.username:
                if User.objects.filter(username=new_username).exists():
                    messages.error(request, 'Este nombre de usuario ya está en uso')
                else:
                    request.user.username = new_username
                    request.user.save()
                    messages.success(request, 'Nombre de usuario cambiado exitosamente')
        
        # Cambiar email
        elif 'cambiar_email' in request.POST:
            new_email = request.POST['new_email']
            try:
                validate_email(new_email)
                if User.objects.filter(email=new_email).exclude(id=request.user.id).exists():
                    messages.error(request, 'Este correo electrónico ya está en uso')
                else:
                    request.user.email = new_email
                    request.user.save()
                    messages.success(request, 'Correo electrónico cambiado exitosamente')
            except ValidationError:
                messages.error(request, 'Ingresa un correo electrónico válido')
        
        # Cambiar nombre y apellido
        elif 'cambiar_perfil' in request.POST:
            request.user.first_name = request.POST['first_name']
            request.user.last_name = request.POST['last_name']
            request.user.save()
            messages.success(request, 'Perfil actualizado exitosamente')
    
    return render(request, 'gestion_cuenta.html')

# Panel de administración (requiere login)
@login_required
def admin_panel(request):
    files = File.objects.all().order_by('-date')
    return render(request, 'admin_panel.html', {'files': files})


@login_required
def edit_file(request, file_id):
    file_obj = get_object_or_404(File, id=file_id)
    if request.method == 'POST':
        file_obj.project = request.POST['project']
        file_obj.author = request.POST['author']
        file_obj.email = request.POST['email']
        file_obj.category = request.POST['category']
        file_obj.save()
        messages.success(request, 'Archivo actualizado exitosamente')
        return redirect('admin_panel')
    return render(request, 'edit_file.html', {'file': file_obj})

@login_required
def delete_file(request, file_id):
    file_obj = get_object_or_404(File, id=file_id)
    if request.method == 'POST':
        file_obj.delete()
        messages.success(request, 'Archivo eliminado exitosamente')
        return redirect('admin_panel')
    return render(request, 'confirm_delete.html', {'file': file_obj})

@login_required
def subir(request):
    if request.method == 'POST':
        try:
            archivo = request.FILES['file']
            file_instance = File.objects.create(
                project=request.POST['project_name'],
                author=request.POST['author_name'],
                email=request.POST['author_email'],
                category=request.POST['category'],
                file=archivo,
                file_name=archivo.name,
                file_type=archivo.content_type,
                file_size=archivo.size,
                date=datetime.now()
            )
            messages.success(request, 'Archivo subido exitosamente')
            return redirect('archivos')
        except Exception as e:
            return render(request, 'subir.html', {'error': str(e)})
    return render(request, 'subir.html')

def archivos(request):
    files = File.objects.all().order_by('-date')
    return render(request, 'archivos.html', {'files': files})

def contacto(request):
    return render(request, 'contacto.html')

def list_files(request):
    files = File.objects.all().order_by('-date')[:10]
    data = [
        {
            'id': f.id,
            'project': f.project,
            'author': f.author,
            'email': f.email,
            'category': f.category,
            'file_name': f.file_name,
            'file_type': f.file_type,
            'file_size': f.file_size,
            'date': f.date.strftime('%Y-%m-%d %H:%M:%S'),
        }
        for f in files
    ]
    return JsonResponse({'files': data})
@login_required
def edit_file(request, file_id):
    file_obj = get_object_or_404(File, id=file_id)
    if request.method == 'POST':
        file_obj.project = request.POST['project']
        file_obj.author = request.POST['author']
        file_obj.email = request.POST['email']
        file_obj.category = request.POST['category']
        file_obj.save()
        messages.success(request, 'Archivo actualizado exitosamente')
        return redirect('admin_panel')
    return render(request, 'edit_file.html', {'file': file_obj})

@login_required
def delete_file(request, file_id):
    try:
        file_obj = get_object_or_404(File, id=file_id)
        
        if request.method == 'POST':
            # Eliminar el archivo físico del sistema de archivos
            if file_obj.file:
                if os.path.isfile(file_obj.file.path):
                    os.remove(file_obj.file.path)
            
            # Eliminar el registro de la base de datos
            file_obj.delete()
            
            messages.success(request, '✅ Archivo eliminado exitosamente')
            return redirect('admin_panel')
        
        # Si es GET, mostrar la página de confirmación
        return render(request, 'confirm_delete.html', {'file': file_obj})
        
    except Exception as e:
        messages.error(request, f'❌ Error al eliminar el archivo: {str(e)}')
        return redirect('admin_panel')