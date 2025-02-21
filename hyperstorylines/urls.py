from django.contrib import admin
from django.urls import path, include
from django.views.generic.base import TemplateView
from . import views

from django.conf.urls.static import static
from django.conf import settings

urlpatterns = (
        [
            path('', TemplateView.as_view(template_name='hyperstorylines/hyperstorylines.html'),
                 name='hyperstorylines_start'),
            path('search/', views.search, name='search'),
            path('datasets-available/', views.get_available_datasets, name='available_datasets'),
            path('get_base_types/', views.get_base_types, name='get_base_types'),
            path('get_dimensions/', views.get_dimensions, name='get_dimensions'),
            path('get_dimensions_aggr/', views.get_dimensions_after_agg, name='get_dimensions_aggr'),
            path('get_source/', views.get_source, name='get_source'),
            path('get_scenes/', views.get_scenes, name='get_scenes'),
            path('get_nested_scenes/', views.get_nested_scenes, name='get_nested_scenes'),
            path('get_barchart_data/', views.get_barchart, name='get_barchart'),
            path('get_search_entity/', views.get_search_entity, name='get_search_entity'),
            path('get_search_entities_feature/', views.get_search_entities_feature, name='get_search_entities_feature'),
            path('get_entity_relationships/', views.get_entity_relationships, name='get_entity_relationships'),
            path('login/', views.login, name='login'),
            path('set_current_dataset/', views.set_current_dataset, name='set_current_dataset'),
            path('set_current_base_type/', views.set_current_base_type, name='set_current_base_type'),
            path('post_group_same_as/', views.add_group_same_as, name='add_group_same_as'),
            path('post_group_manual/', views.add_group_manual, name='add_group_manual'),
            path('post_group_delete_manual/', views.delete_manual_groups, name='delete_manual_groups'),
            path('post_reset_group_manual/', views.reset_manual_groups, name='reset_manual_groups'),
        ] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT))
