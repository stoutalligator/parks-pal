# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-108.523, 37.131, -108.432, 37.221), (-108.471, 37.274, -108.389, 37.347)]
RIVERS = []
LAKES = True
ROADS = False
RELIEF = 150
UNIT = 'MEVE'

TRAILS = {
    'balcony-house': dict(type='outAndBack', head='Balcony House parking (Cliff Palace Loop)', miles=0.3,
        legs=[(['Balcony House Trail'], [(-108.464001, 37.160853), (-108.46486, 37.162552), (-108.465234, 37.162543)])]),
    # down through the dwelling to the exit; the walk back along the rim is not mapped
    'cliff-palace': dict(type='loop', head='Cliff Palace Overlook', miles=0.25,
        legs=[(['Cliff Palace Trail'], [(-108.472141, 37.166254), (-108.473496, 37.166879), (-108.473171, 37.167766)])]),
    'knife-edge': dict(type='outAndBack', head='Morefield Campground', miles=1.0,
        legs=[(['Knife Edge Trail'], [(-108.425367, 37.30427), (-108.427593, 37.305412), (-108.430256, 37.30555), (-108.432476, 37.306643), (-108.435117, 37.30706), (-108.437532, 37.306153), (-108.440138, 37.305661), (-108.441295, 37.304773)])]),
    'petroglyph-point': dict(type='loop', head='Chapin Mesa Museum', miles=2.4,
        legs=[(['Petroglyph Trail'], [(-108.48758, 37.183639), (-108.488153, 37.181791), (-108.488449, 37.180102), (-108.490431, 37.178364), (-108.489347, 37.177269), (-108.490967, 37.175937), (-108.492505, 37.174633), (-108.493001, 37.172541), (-108.491892, 37.174258), (-108.490518, 37.175543), (-108.489062, 37.177211), (-108.488918, 37.178979), (-108.487156, 37.180626), (-108.486771, 37.182529), (-108.486501, 37.184408), (-108.487839, 37.184329)])]),
    'point-lookout': dict(type='outAndBack', head='Morefield area trailhead', miles=1.1,
        legs=[(['Point Lookout Trail'], [(-108.420113, 37.307105), (-108.421103, 37.308966), (-108.419774, 37.309631), (-108.419409, 37.310331), (-108.419411, 37.31082), (-108.419263, 37.312921), (-108.418707, 37.31495), (-108.419757, 37.316643)])]),
    'soda-canyon-overlook': dict(type='outAndBack', head='Soda Canyon trailhead (Cliff Palace Loop)', miles=0.6,
        legs=[(['Soda Canyon Overlook Trail'], [(-108.469889, 37.167576), (-108.468108, 37.168866), (-108.466506, 37.168272), (-108.464363, 37.166834), (-108.462403, 37.165998)])]),
    'spruce-canyon': dict(type='loop', head='Chapin Mesa Museum', miles=2.4,
        legs=[(['Spruce Canyon Trail'], [(-108.487616, 37.183223), (-108.488717, 37.181934), (-108.489233, 37.180554), (-108.490183, 37.180175), (-108.491652, 37.18093), (-108.492277, 37.183178), (-108.492559, 37.185325), (-108.491457, 37.187412), (-108.490735, 37.188801), (-108.48902, 37.189601), (-108.487466, 37.191471), (-108.487414, 37.189791), (-108.488526, 37.18786), (-108.489816, 37.185955), (-108.490393, 37.183868)])]),
    'square-tower-overlook': dict(type='outAndBack', head='Square Tower House Overlook (Mesa Top Loop)', miles=0.05,
        legs=[(['Square Tower House Trail'], [(-108.491038, 37.16696), (-108.491567, 37.165724)])]),
}
