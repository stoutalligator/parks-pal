# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-80.249, 25.373, -80.144, 25.554), (-80.365, 25.433, -80.301, 25.495)]
RIVERS = []
LAKES = True
ROADS = False
SEA = True
RELIEF = 150
UNIT = 'BISC'
OSM = True

TRAILS = {
    'boca-chita': dict(type='loop', head='Boca Chita Harbor', miles=1.0, src='osm',
        legs=[(['Boca Chita Trail'], [(-80.1746, 25.524114), (-80.176238, 25.523133), (-80.176157, 25.52138), (-80.173894, 25.522479), (-80.174901, 25.523603), (-80.1746, 25.524114)])]),
    'convoy-point': dict(type='outAndBack', head='Dante Fascell Visitor Center', miles=0.15, src='osm',
        legs=[(['Convoy Point Jetty Walk'], [(-80.335425, 25.464723), (-80.333722, 25.464344), (-80.33144, 25.463333), (-80.330975, 25.463354)])]),
    'spite-highway': dict(type='oneWay', head='Elliott Key Harbor', miles=7.0, src='osm',
        legs=[(['Elliott Key Trail'], [(-80.179475, 25.493196), (-80.179488, 25.491054), (-80.179513, 25.486724), (-80.180288, 25.485472), (-80.182274, 25.482259), (-80.184647, 25.47953), (-80.185896, 25.477398), (-80.18747, 25.474038), (-80.188007, 25.470091), (-80.189419, 25.467045), (-80.191942, 25.462241), (-80.19198, 25.458023), (-80.191841, 25.45312), (-80.193185, 25.450976), (-80.194553, 25.449089), (-80.197364, 25.445288), (-80.198938, 25.442626), (-80.199712, 25.440889), (-80.201761, 25.43658), (-80.203847, 25.432011), (-80.204884, 25.429676), (-80.205858, 25.425659), (-80.205309, 25.422196), (-80.207095, 25.417728), (-80.20752, 25.415099), (-80.208619, 25.413113), (-80.211217, 25.410484), (-80.213928, 25.407539), (-80.2182, 25.403624), (-80.219424, 25.402789)])]),
    # no trail line in any source
    'adams-key': dict(type='mapOnly', head='Adams Key Trail', pin=(-80.234, 25.398)),
    # no trail line in any source
    'mangrove-nature': dict(type='mapOnly', head='Mangrove Nature Trail', pin=(-80.334, 25.464)),
    # no trail line in any source
    'sands-key': dict(type='mapOnly', head='Sands Key Nature Walk', pin=(-80.185, 25.5)),
    # no trail line in any source
    'totten-key': dict(type='mapOnly', head='Totten Key Trail', pin=(-80.255, 25.388)),
}
