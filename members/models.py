from django.db import models
from django.contrib.auth.models import User

class File(models.Model):
    project = models.CharField(max_length=255)
    author = models.CharField(max_length=255)
    email = models.EmailField(max_length=255)
    category = models.CharField(max_length=100)
    file = models.FileField(upload_to='uploads/')
    file_name = models.CharField(max_length=255, default='unknown')
    file_type = models.CharField(max_length=100, default='application/octet-stream')
    file_size = models.IntegerField(default=0)
    date = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=['date']),
            models.Index(fields=['category']),
            models.Index(fields=['author']),
        ]

    def __str__(self):
        return self.project