# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
RIVERS = []
LAKES = True
ROADS = False
RELIEF = 150
UNIT = 'KOVA'

TRAILS = {
    # cross-country route with no trail
    'baldwin-peninsula-route': dict(type='mapOnly', head='Baldwin Peninsula Overlook Route', pin=(-162.59, 66.898)),
    # cross-country route with no trail
    'great-dunes-route': dict(type='mapOnly', head='Great Kobuk Sand Dunes Route', pin=(-158.9, 67.05)),
    # cross-country route with no trail
    'hunt-river-route': dict(type='mapOnly', head='Hunt River Route', pin=(-159.0, 67.15)),
    # cross-country route with no trail
    'kavet-creek-route': dict(type='mapOnly', head='Kavet Creek Route', pin=(-159.05, 67.1)),
    # cross-country route with no trail
    'little-dunes-route': dict(type='mapOnly', head='Little Kobuk Dunes Route', pin=(-159.6, 67.09)),
    # cross-country route with no trail
    'onion-portage-route': dict(type='mapOnly', head='Onion Portage Overlook Route', pin=(-158.29, 67.11)),
    # cross-country route with no trail
    'salmon-river-route': dict(type='mapOnly', head='Salmon River Route', pin=(-159.85, 67.3)),
    # cross-country route with no trail
    'tagraq-hill-route': dict(type='mapOnly', head='Tagraq Hill Route', pin=(-159.3, 67.1)),
}
