# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-82.904, 24.598, -82.842, 24.659)]
RIVERS = []
LAKES = True
ROADS = False
SEA = True
RELIEF = 150
UNIT = 'DRTO'

TRAILS = {
    'fort-jefferson': dict(type='loop', head='Fort Jefferson dock', miles=0.7,
        legs=[(['Fort Jefferson Pathway'], [(-82.872471, 24.627594), (-82.873915, 24.628987), (-82.872926, 24.628331), (-82.872471, 24.627594)])]),
    # source has only a 0.2 mi scrap of path
    'garden-key': dict(type='mapOnly', head='Garden Key Nature Trail', pin=(-82.8737, 24.6282)),
    # walk around the fort with no line of its own
    'bush-key': dict(type='mapOnly', head='Bush Key Sandbar Walk', pin=(-82.869, 24.628)),
    # walk around the fort with no line of its own
    'coaling-dock': dict(type='mapOnly', head='North Coaling Dock Trail', pin=(-82.875, 24.6295)),
    # walk around the fort with no line of its own
    'loggerhead-key': dict(type='mapOnly', head='Loggerhead Key Nature Walk', pin=(-82.921, 24.633)),
    # walk around the fort with no line of its own
    'moat-wall': dict(type='mapOnly', head='Moat Wall Walk', pin=(-82.873, 24.6276)),
    # walk around the fort with no line of its own
    'seaplane-ramp': dict(type='mapOnly', head='Seaplane Ramp Walk', pin=(-82.8722, 24.6265)),
    # walk around the fort with no line of its own
    'south-swim-beach': dict(type='mapOnly', head='South Swim Beach Walk', pin=(-82.8735, 24.6255)),
}
