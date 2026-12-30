# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-90.218, 38.586, -90.152, 38.663)]
RIVERS = []
LAKES = True
ROADS = False
RELIEF = 150
UNIT = 'JEFF'
OSM = True

TRAILS = {
    'riverfront': dict(type='outAndBack', head='Gateway Arch grounds riverfront', miles=1.0, src='osm',
        joins=[[(-90.182229, 38.629059), (-90.182177, 38.629367)]],
        legs=[(['Riverfront Trail'], [(-90.187241, 38.615582), (-90.186501, 38.617642), (-90.185742, 38.619843), (-90.184781, 38.621995), (-90.18394, 38.624057), (-90.182858, 38.626635), (-90.182377, 38.628329), (-90.181823, 38.630872), (-90.181556, 38.632862)])]),
    'leonor-sullivan': dict(type='outAndBack', head='Leonor K. Sullivan Boulevard', miles=1.25, src='osm',
        joins=[[(-90.182229, 38.629059), (-90.182177, 38.629367)]],
        legs=[(['Riverfront Trail'], [(-90.187241, 38.615582), (-90.186501, 38.617642), (-90.185742, 38.619843), (-90.184781, 38.621995), (-90.18394, 38.624057), (-90.182858, 38.626635), (-90.182377, 38.628329), (-90.181823, 38.630872), (-90.181556, 38.632862)])]),
    # city sidewalk walk with no trail line
    'chouteaus-landing': dict(type='mapOnly', head="Chouteau's Landing Trail", pin=(-90.183, 38.619)),
    # city sidewalk walk with no trail line
    'eads-bridge': dict(type='mapOnly', head='Eads Bridge Riverwalk', pin=(-90.182, 38.629)),
    # city sidewalk walk with no trail line
    'kiener-plaza': dict(type='mapOnly', head='Kiener Plaza Walk', pin=(-90.19, 38.6256)),
    # city sidewalk walk with no trail line
    'luther-ely-smith': dict(type='mapOnly', head='Luther Ely Smith Square Path', pin=(-90.1875, 38.6252)),
    # city sidewalk walk with no trail line
    'old-courthouse-loop': dict(type='mapOnly', head='Old Courthouse Loop', pin=(-90.189, 38.6258)),
    'grounds-loop': dict(type='loop', head='Gateway Arch', miles=1.0,
        joins=[[(-90.187533, 38.623865), (-90.187425, 38.624297)], [(-90.186783, 38.625463), (-90.187131, 38.624781)]],
        legs=[(['Gateway Arch Trail'], [(-90.186196, 38.619421), (-90.188397, 38.62048), (-90.187795, 38.62267), (-90.187131, 38.624781), (-90.185862, 38.627371), (-90.185113, 38.629344), (-90.18335, 38.628364), (-90.182552, 38.629129)])]),
}
