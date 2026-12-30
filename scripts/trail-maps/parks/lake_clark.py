# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-154.342, 60.151, -154.221, 60.227)]
RIVERS = []
LAKES = True
ROADS = False
SEA = True
RELIEF = 150
UNIT = 'LACL'

TRAILS = {
    'kontrashibuna-lake': dict(type='outAndBack', head='Port Alsworth (Tanalian Trailhead)', miles=1.75,
        legs=[(['Kontrashibuna Lake Trail', 'Tanalian Falls Trail', 'Beaver Pond Trail'], [(-154.312431, 60.197061), (-154.308773, 60.196172), (-154.30483, 60.195915), (-154.300775, 60.19626), (-154.296683, 60.195614), (-154.293467, 60.194096), (-154.291119, 60.192452), (-154.287382, 60.193029), (-154.283632, 60.192624), (-154.281867, 60.191737), (-154.277909, 60.191122), (-154.274398, 60.190128), (-154.272523, 60.188351), (-154.271687, 60.186608), (-154.270377, 60.184844), (-154.26695, 60.184139), (-154.264737, 60.182526), (-154.261037, 60.182217), (-154.257482, 60.182913), (-154.25357, 60.182783), (-154.25137, 60.181311)])]),
    'tanalian-falls': dict(type='outAndBack', head='Port Alsworth', miles=2.0, src='nps',
        legs=[(['*'], [(-154.3129, 60.1972), (-154.2732, 60.1891)])]),
    'tanalian-mountain': dict(type='outAndBack', head='Port Alsworth (Tanalian Trailhead)', miles=4.3,
        legs=[(['Tanalian Mountain Trail', 'Tanalian Falls Trail', 'Beaver Pond Trail'], [(-154.312431, 60.197061), (-154.308773, 60.196172), (-154.30483, 60.195915), (-154.300775, 60.19626), (-154.296683, 60.195614), (-154.293467, 60.194096), (-154.291119, 60.192452), (-154.287382, 60.193029), (-154.283632, 60.192624), (-154.281867, 60.191737), (-154.277909, 60.191122), (-154.274959, 60.190708), (-154.225571, 60.200605)])]),
    # off-trail route
    'chinitna-bay-route': dict(type='mapOnly', head='Chinitna Bay Route', pin=(-153.02, 59.83)),
    # no trail line
    'crescent-lake': dict(type='mapOnly', head='Crescent Lake Trail', pin=(-152.95, 60.39)),
    # no line in any source
    'portage': dict(type='mapOnly', head='Portage Trail', pin=(-154.32, 60.2)),
    # beach walk with no line
    'silver-salmon-beach': dict(type='mapOnly', head='Beach Route (Silver Salmon Creek)', pin=(-152.66, 59.98)),
    # off-trail route
    'telaquana-route': dict(type='mapOnly', head='Telaquana Route', pin=(-153.92, 60.95)),
}
