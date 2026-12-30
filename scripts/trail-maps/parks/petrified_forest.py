# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-109.897, 34.775, -109.826, 34.846), (-109.824, 34.907, -109.726, 35.006), (-109.822, 34.834, -109.759, 34.897), (-109.818, 35.05, -109.754, 35.114)]
RIVERS = []
LAKES = True
ROADS = False
RELIEF = 150
UNIT = 'PEFO'

TRAILS = {
    'agate-house': dict(type='outAndBack', head='Rainbow Forest Museum', miles=1.0,
        legs=[(['Agate House Trail', 'Long Logs Trail'], [(-109.861846, 34.814701), (-109.861777, 34.812858), (-109.860216, 34.81113), (-109.85893, 34.809407), (-109.860181, 34.807472), (-109.861523, 34.805684), (-109.861548, 34.805106)])]),
    'blue-mesa': dict(type='loop', head='Blue Mesa Sun Shelter', miles=1.0,
        legs=[(['Blue Mesa'], [(-109.756253, 34.939428), (-109.758727, 34.939138), (-109.760908, 34.938795), (-109.761169, 34.936749), (-109.759727, 34.937107), (-109.759732, 34.938897), (-109.757534, 34.939341), (-109.756253, 34.939428)])]),
    'crystal-forest': dict(type='loop', head='Crystal Forest parking', miles=0.75,
        legs=[(['Crystal Forest Trail'], [(-109.791856, 34.863758), (-109.790593, 34.865378), (-109.78933, 34.866679), (-109.788543, 34.86538), (-109.788777, 34.864521), (-109.790668, 34.864243), (-109.791856, 34.863758)])]),
    'giant-logs': dict(type='loop', head='Rainbow Forest Museum', miles=0.4,
        joins=[[(-109.86608, 34.816066), (-109.866955, 34.814534)], [(-109.865911, 34.815321), (-109.866713, 34.814742)]],
        legs=[(['Giant Logs Trail'], [(-109.865911, 34.815321), (-109.867263, 34.815501), (-109.866929, 34.814503), (-109.865911, 34.815321)])]),
    'long-logs': dict(type='loop', head='Rainbow Forest Museum', miles=1.6,
        legs=[(['Long Logs Trail'], [(-109.861846, 34.814701), (-109.861777, 34.812858), (-109.860216, 34.81113), (-109.858224, 34.81014), (-109.857092, 34.809209), (-109.855673, 34.810741), (-109.85627, 34.81129), (-109.85828, 34.810362), (-109.860216, 34.81113), (-109.861888, 34.813016), (-109.861846, 34.814701)])]),
    'painted-desert-rim': dict(type='outAndBack', head='Tawa Point', miles=0.5,
        legs=[(['Rim Trail'], [(-109.783595, 35.080274), (-109.784829, 35.080621), (-109.786159, 35.081559), (-109.787504, 35.083055), (-109.788472, 35.083578)])]),
    'puerco-pueblo': dict(type='loop', head='Puerco Pueblo parking', miles=0.3,
        legs=[(['Puerco Loop'], [(-109.793943, 34.975912), (-109.793728, 34.974834), (-109.793943, 34.975912)])]),
    # off-trail route
    'devils-playground': dict(type='mapOnly', head="Devil's Playground Route", pin=(-109.88, 34.94)),
}
