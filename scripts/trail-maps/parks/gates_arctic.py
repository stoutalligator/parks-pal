# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
RIVERS = []
LAKES = True
ROADS = False
RELIEF = 150
UNIT = 'GAAR'

TRAILS = {
    # wilderness route with no trail
    'alatna-river': dict(type='mapOnly', head='Alatna River Route', pin=(-153.7, 67.4)),
    # wilderness route with no trail
    'anaktuvuk-pass': dict(type='mapOnly', head='Anaktuvuk Pass Route', pin=(-151.7358, 68.1433)),
    # wilderness route with no trail
    'arrigetch-peaks': dict(type='mapOnly', head='Arrigetch Peaks Route', pin=(-154.06, 67.43)),
    # wilderness route with no trail
    'circle-lake': dict(type='mapOnly', head='Circle Lake Route', pin=(-154.3, 67.3)),
    # wilderness route with no trail
    'mount-igikpak': dict(type='mapOnly', head='Mount Igikpak Route', pin=(-154.97, 67.41)),
    # wilderness route with no trail
    'noatak-river': dict(type='mapOnly', head='Noatak River Route', pin=(-155.5, 67.9)),
    # wilderness route with no trail
    'summit-lake': dict(type='mapOnly', head='Summit Lake Route', pin=(-154.0, 68.05)),
    # wilderness route with no trail
    'walker-lake': dict(type='mapOnly', head='Walker Lake Route', pin=(-154.36, 67.12)),
}
