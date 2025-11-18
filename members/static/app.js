document.addEventListener('DOMContentLoaded', () => {
    // 1. Inicializar dropdowns del menú
    inicializarDropdowns();

    // 2. Mostrar archivos en archivos.html (si es necesario)
    if (document.getElementById('fileList')) {
        cargarArchivos();
    }

    // 3. Mostrar archivos recientes en index.html (página de login)
    if (document.getElementById('recentFiles')) {
        cargarArchivosRecientes();
    }

    // 4. Manejar formulario de subida de archivos
    if (document.getElementById('uploadForm')) {
        manejarSubidaArchivos();
    }

    // 5. Validaciones de formularios
    inicializarValidaciones();

    // 6. Manejar mensajes flash
    manejarMensajes();

    // 7. Funcionalidad de búsqueda/filtrado (si existe)
    inicializarFiltros();
});

// ===== FUNCIONES PRINCIPALES =====

function inicializarDropdowns() {
    // Manejar dropdown del menú de cuenta
    const dropdowns = document.querySelectorAll('.dropdown');
    
    dropdowns.forEach(dropdown => {
        dropdown.addEventListener('mouseenter', function() {
            this.querySelector('.dropdown-menu').style.display = 'block';
        });
        
        dropdown.addEventListener('mouseleave', function() {
            this.querySelector('.dropdown-menu').style.display = 'none';
        });
    });

    // Cerrar dropdown al hacer clic fuera
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.dropdown')) {
            document.querySelectorAll('.dropdown-menu').forEach(menu => {
                menu.style.display = 'none';
            });
        }
    });
}

function cargarArchivos() {
    fetch('/api/files/')
        .then(response => {
            if (!response.ok) {
                throw new Error('Error al cargar archivos');
            }
            return response.json();
        })
        .then(data => {
            const container = document.getElementById('fileList');
            if (!container) return;
            
            container.innerHTML = '';
            
            if (data.files && data.files.length > 0) {
                data.files.forEach(file => {
                    const fileElement = crearElementoArchivo(file);
                    container.appendChild(fileElement);
                });
            } else {
                container.innerHTML = '<p>No hay archivos subidos aún.</p>';
            }
        })
        .catch(error => {
            console.error('Error:', error);
            const container = document.getElementById('fileList');
            if (container) {
                container.innerHTML = '<p>Error al cargar los archivos. Intenta recargar la página.</p>';
            }
        });
}

function cargarArchivosRecientes() {
    fetch('/api/files/')
        .then(response => response.json())
        .then(data => {
            const container = document.getElementById('recentFiles');
            if (!container) return;
            
            container.innerHTML = '';
            
            if (data.files && data.files.length > 0) {
                // Mostrar solo los últimos 5 archivos
                const archivosRecientes = data.files.slice(0, 5);
                
                archivosRecientes.forEach(file => {
                    const fileElement = crearElementoArchivo(file);
                    container.appendChild(fileElement);
                });
                
                // Agregar enlace para ver todos si hay más de 5
                if (data.files.length > 5) {
                    const verTodosLink = document.createElement('a');
                    verTodosLink.href = '/archivos/';
                    verTodosLink.className = 'view-all';
                    verTodosLink.textContent = 'Ver todos los archivos →';
                    container.appendChild(verTodosLink);
                }
            } else {
                container.innerHTML = '<p>No hay archivos subidos aún.</p>';
            }
        })
        .catch(error => {
            console.error('Error:', error);
        });
}

function crearElementoArchivo(file) {
    const fileElement = document.createElement('div');
    fileElement.className = 'file-item';
    fileElement.innerHTML = `
        <h3>${escapeHtml(file.project)}</h3>
        <p><strong>Categoría:</strong> ${escapeHtml(file.category)}</p>
        <p><strong>Autor:</strong> ${escapeHtml(file.author)}</p>
        <p><strong>Correo:</strong> ${escapeHtml(file.email)}</p>
        <p><strong>Archivo:</strong> ${escapeHtml(file.file_name)}</p>
        <p><strong>Tamaño:</strong> ${formatearTamañoArchivo(file.file_size)}</p>
        <p><small>Subido: ${new Date(file.date).toLocaleDateString('es-ES')}</small></p>
        <div class="file-actions">
            <a href="/api/download/${file.id}" class="download-btn" download>Descargar</a>
        </div>
    `;
    return fileElement;
}

function manejarSubidaArchivos() {
    const form = document.getElementById('uploadForm');
    
    form.addEventListener('submit', function(event) {
        event.preventDefault();
        
        const submitButton = form.querySelector('button[type="submit"]');
        const originalText = submitButton.textContent;
        
        // Validar formulario antes de enviar
        if (!validarFormularioSubida(form)) {
            return;
        }
        
        // Mostrar loading
        submitButton.textContent = 'Subiendo...';
        submitButton.disabled = true;
        
        const formData = new FormData(form);
        
        fetch('/subir/', {
            method: 'POST',
            body: formData,
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(response => {
            if (response.redirected) {
                // Redirección normal (éxito)
                window.location.href = response.url;
                return;
            }
            return response.json();
        })
        .then(result => {
            if (result && result.success) {
                mostrarMensaje('Archivo subido exitosamente!', 'success');
                setTimeout(() => {
                    window.location.href = '/archivos/';
                }, 1500);
            } else if (result) {
                throw new Error(result.error || 'Error al subir archivo');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            mostrarMensaje('Error al subir archivo: ' + error.message, 'error');
        })
        .finally(() => {
            // Restaurar botón
            submitButton.textContent = originalText;
            submitButton.disabled = false;
        });
    });
}

function inicializarValidaciones() {
    // Validación de formulario de cambio de contraseña
    const formCambioPassword = document.querySelector('form[name="cambiar_password"]');
    if (formCambioPassword) {
        formCambioPassword.addEventListener('submit', function(e) {
            const nuevaPassword = this.querySelector('input[name="new_password1"]').value;
            const confirmarPassword = this.querySelector('input[name="new_password2"]').value;
            
            if (nuevaPassword.length < 8) {
                e.preventDefault();
                mostrarMensaje('La contraseña debe tener al menos 8 caracteres', 'error');
                return false;
            }
            
            if (nuevaPassword !== confirmarPassword) {
                e.preventDefault();
                mostrarMensaje('Las contraseñas no coinciden', 'error');
                return false;
            }
        });
    }
    
    // Validación de formulario de cambio de usuario
    const formCambioUsuario = document.querySelector('form[name="cambiar_username"]');
    if (formCambioUsuario) {
        formCambioUsuario.addEventListener('submit', function(e) {
            const nuevoUsuario = this.querySelector('input[name="new_username"]').value;
            
            if (nuevoUsuario.length < 3) {
                e.preventDefault();
                mostrarMensaje('El usuario debe tener al menos 3 caracteres', 'error');
                return false;
            }
        });
    }
    
    // Validación en tiempo real para formularios
    const inputs = document.querySelectorAll('input[required]');
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            validarCampo(this);
        });
    });
}

function validarFormularioSubida(form) {
    const camposRequeridos = form.querySelectorAll('input[required], select[required]');
    let valido = true;
    
    camposRequeridos.forEach(campo => {
        if (!validarCampo(campo)) {
            valido = false;
        }
    });
    
    // Validar archivo
    const archivoInput = form.querySelector('input[type="file"]');
    if (archivoInput && archivoInput.files.length === 0) {
        mostrarErrorCampo(archivoInput, 'Debes seleccionar un archivo');
        valido = false;
    }
    
    return valido;
}

function validarCampo(campo) {
    if (!campo.value.trim()) {
        mostrarErrorCampo(campo, 'Este campo es requerido');
        return false;
    }
    
    if (campo.type === 'email' && !validarEmail(campo.value)) {
        mostrarErrorCampo(campo, 'Ingresa un email válido');
        return false;
    }
    
    if (campo.type === 'file' && campo.files.length === 0) {
        mostrarErrorCampo(campo, 'Debes seleccionar un archivo');
        return false;
    }
    
    limpiarErrorCampo(campo);
    return true;
}

function mostrarErrorCampo(campo, mensaje) {
    limpiarErrorCampo(campo);
    campo.style.borderColor = '#FF3B3B';
    
    const errorElement = document.createElement('div');
    errorElement.className = 'error-mensaje';
    errorElement.style.color = '#FF3B3B';
    errorElement.style.fontSize = '14px';
    errorElement.style.marginTop = '5px';
    errorElement.textContent = mensaje;
    
    campo.parentNode.appendChild(errorElement);
}

function limpiarErrorCampo(campo) {
    campo.style.borderColor = '';
    const errorExistente = campo.parentNode.querySelector('.error-mensaje');
    if (errorExistente) {
        errorExistente.remove();
    }
}

function manejarMensajes() {
    // Auto-ocultar mensajes después de 5 segundos
    const mensajes = document.querySelectorAll('.message, [style*="color: red"], [style*="color: green"]');
    mensajes.forEach(mensaje => {
        setTimeout(() => {
            mensaje.style.opacity = '0';
            mensaje.style.transition = 'opacity 0.5s';
            setTimeout(() => mensaje.remove(), 500);
        }, 5000);
    });
}

function inicializarFiltros() {
    const filtroCategoria = document.getElementById('filtro-categoria');
    if (filtroCategoria) {
        filtroCategoria.addEventListener('change', function() {
            filtrarArchivosPorCategoria(this.value);
        });
    }
    
    const buscador = document.getElementById('buscador-archivos');
    if (buscador) {
        buscador.addEventListener('input', function() {
            buscarArchivos(this.value);
        });
    }
}

// ===== FUNCIONES UTILITARIAS =====

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatearTamañoArchivo(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function validarEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function mostrarMensaje(mensaje, tipo = 'info') {
    // Remover mensajes existentes
    const mensajesExistentes = document.querySelectorAll('.mensaje-flotante');
    mensajesExistentes.forEach(msg => msg.remove());
    
    const mensajeElement = document.createElement('div');
    mensajeElement.className = `mensaje-flotante ${tipo}`;
    mensajeElement.textContent = mensaje;
    
    // Estilos del mensaje flotante
    mensajeElement.style.position = 'fixed';
    mensajeElement.style.top = '20px';
    mensajeElement.style.right = '20px';
    mensajeElement.style.padding = '15px 20px';
    mensajeElement.style.borderRadius = '5px';
    mensajeElement.style.color = 'white';
    mensajeElement.style.zIndex = '10000';
    mensajeElement.style.fontWeight = 'bold';
    mensajeElement.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
    mensajeElement.style.animation = 'slideIn 0.3s ease-out';
    
    if (tipo === 'success') {
        mensajeElement.style.background = '#4CAF50';
    } else if (tipo === 'error') {
        mensajeElement.style.background = '#FF3B3B';
    } else {
        mensajeElement.style.background = '#2196F3';
    }
    
    document.body.appendChild(mensajeElement);
    
    // Auto-remover después de 5 segundos
    setTimeout(() => {
        mensajeElement.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => mensajeElement.remove(), 300);
    }, 5000);
}

function filtrarArchivosPorCategoria(categoria) {
    const archivos = document.querySelectorAll('.file-item');
    
    archivos.forEach(archivo => {
        const categoriaArchivo = archivo.querySelector('p:nth-child(2)').textContent.replace('Categoría: ', '');
        
        if (categoria === 'todas' || categoriaArchivo === categoria) {
            archivo.style.display = 'block';
        } else {
            archivo.style.display = 'none';
        }
    });
}

function buscarArchivos(termino) {
    const archivos = document.querySelectorAll('.file-item');
    const terminoLower = termino.toLowerCase();
    
    archivos.forEach(archivo => {
        const textoArchivo = archivo.textContent.toLowerCase();
        
        if (textoArchivo.includes(terminoLower)) {
            archivo.style.display = 'block';
        } else {
            archivo.style.display = 'none';
        }
    });
}

// ===== ANIMACIONES CSS =====
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .file-item {
        transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    
    .file-item:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(255, 59, 59, 0.2);
    }
    
    .download-btn, .edit-btn, .delete-btn {
        transition: all 0.3s ease;
    }
    
    .download-btn:hover, .edit-btn:hover, .delete-btn:hover {
        transform: scale(1.05);
    }
    
    input:focus, textarea:focus, select:focus {
        outline: none;
        box-shadow: 0 0 5px rgba(255, 59, 59, 0.5);
    }
`;
document.head.appendChild(style);

// ===== MANEJADOR DE ERRORES GLOBAL =====
window.addEventListener('error', function(e) {
    console.error('Error global:', e.error);
});

// ===== OFFLINE DETECTION =====
window.addEventListener('online', function() {
    mostrarMensaje('Conexión restaurada', 'success');
});

window.addEventListener('offline', function() {
    mostrarMensaje('Estás sin conexión', 'error');
});

// ===== EXPORTAR FUNCIONES PARA USO GLOBAL (si es necesario) =====
window.App = {
    mostrarMensaje,
    formatearTamañoArchivo,
    validarEmail
};
function inicializarValidacionesRegistro() {
    const formRegistro = document.getElementById('form-registro');
    if (formRegistro) {
        formRegistro.addEventListener('submit', function(e) {
            if (!validarFormularioRegistro(this)) {
                e.preventDefault();
            }
        });
        
        // Validación en tiempo real
        const inputs = this.querySelectorAll('input[required]');
        inputs.forEach(input => {
            input.addEventListener('blur', function() {
                validarCampoRegistro(this);
            });
        });
    }
}

function validarFormularioRegistro(form) {
    const username = form.querySelector('input[name="username"]').value;
    const email = form.querySelector('input[name="email"]').value;
    const password1 = form.querySelector('input[name="password1"]').value;
    const password2 = form.querySelector('input[name="password2"]').value;
    
    let valido = true;
    
    // Validar username
    if (username.length < 3) {
        mostrarError('El usuario debe tener al menos 3 caracteres');
        valido = false;
    }
    
    // Validar email
    if (!validarEmail(email)) {
        mostrarError('Ingresa un correo electrónico válido');
        valido = false;
    }
    
    // Validar contraseña
    if (password1.length < 8) {
        mostrarError('La contraseña debe tener al menos 8 caracteres');
        valido = false;
    }
    
    if (password1 !== password2) {
        mostrarError('Las contraseñas no coinciden');
        valido = false;
    }
    
    return valido;
}

function validarCampoRegistro(campo) {
    // Implementar validación específica por tipo de campo
}