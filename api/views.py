from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from supabase import create_client, Client

supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)

@api_view(['GET'])
def get_water_points(request):
    response = supabase.table('water_points').select('*').execute()
    return Response(response.data)

@api_view(['POST'])
def add_water_point(request):
    name = request.data.get('name')
    sector = request.data.get('sector')

    if not name or not sector:
        return Response({"error": "Name and sector are required."}, status=status.HTTP_400_BAD_REQUEST)

    new_point = {
        "name": name,
        "sector": sector,
        "status": "working"
    }
    
    response = supabase.table('water_points').insert(new_point).execute()
    return Response(response.data[0], status=status.HTTP_201_CREATED)

@api_view(['GET'])
def get_faults(request):
    response = supabase.table('faults').select('*').eq('status', 'open').execute()
    return Response(response.data)

@api_view(['POST'])
def report_fault(request):
    point_id = request.data.get('point_id')
    description = request.data.get('description')

    point = supabase.table('water_points').select('*').eq('id', point_id).execute()
    if not point.data:
        return Response({"error": "Water point does not exist."}, status=status.HTTP_404_NOT_FOUND)

    new_fault = {
        "point_id": point_id,
        "description": description,
        "status": "open"
    }
    supabase.table('faults').insert(new_fault).execute()
    supabase.table('water_points').update({"status": "broken"}).eq('id', point_id).execute()

    return Response({"message": "Fault reported."}, status=status.HTTP_201_CREATED)

@api_view(['PUT'])
def resolve_fault(request, point_id):
    """Mark a fault as repaired and set the water point back to working"""
    # 1. Update water point to working
    supabase.table('water_points').update({"status": "working"}).eq('id', point_id).execute()
    
    # 2. Mark all open faults for this point as repaired
    supabase.table('faults').update({"status": "repaired"}).eq('point_id', point_id).eq('status', 'open').execute()
    
    return Response({"message": "Fault resolved successfully."}, status=status.HTTP_200_OK)