BOXES = [(-110.90, 44.48, -110.80, 44.56), (-110.49, 44.76, -110.40, 44.82), (-110.36, 44.53, -110.22, 44.60), (-110.76, 44.90, -110.68, 44.97)]
RIVERS = []
LAKES = True
ROADS = True

TRAILS = {
    'fairy-falls': dict(type='outAndBack', head='Fairy Falls Trailhead', miles=2.7, legs=[
        (['Fairy Falls Trail', 'Fairy Falls Spur Trail'], [(-110.832538, 44.51559), (-110.869861, 44.525112)])]),
    'mount-washburn': dict(type='outAndBack', head='Dunraven Pass Trailhead', miles=3.1, legs=[
        (['Mount Washburn South Trail'], [(-110.453517, 44.78486), (-110.433856, 44.797561)])]),
    'storm-point': dict(type='loop', head='Storm Point Trailhead (Indian Pond)', miles=2.3, legs=[
        (['Storm Point Trail'], [(-110.32771, 44.559418), (-110.33126, 44.55413), (-110.33336, 44.54845),
                                 (-110.33727, 44.55290), (-110.33263, 44.55595), (-110.33126, 44.55413), (-110.32771, 44.559418)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'YELL'
OSM = True
TRAILS.update({
    'bunsen-peak': dict(type='outAndBack', head='Bunsen Peak Trailhead (south of Mammoth)', miles=2.1,
        legs=[(['Bunsen Peak Trail'], [(-110.727731, 44.932121), (-110.726266, 44.933083), (-110.723629, 44.933903), (-110.720278, 44.933577), (-110.717446, 44.933665), (-110.715125, 44.933385), (-110.711171, 44.934608), (-110.709359, 44.935067), (-110.707646, 44.934338), (-110.707472, 44.933203)])]),
    'grand-prismatic-overlook': dict(type='outAndBack', head='Fairy Falls Trailhead', miles=0.6,
        legs=[(['osm:Fountain Flats Drive', 'osm:Fairy Falls Trail', 'osm:Grand Prismatic Overlook Trail'], [(-110.8325, 44.51543), (-110.83703, 44.52274), (-110.84036, 44.52348)])]),
    'uncle-toms': dict(type='outAndBack', head="Uncle Tom's Point parking (South Rim Drive)", miles=0.3, src='osm',
        legs=[(["Uncle Tom's Trail"], [(-110.494995, 44.716334), (-110.494795, 44.717147), (-110.494601, 44.717879)])]),
    'pelican-valley': dict(type='outAndBack', head='Pelican Valley Trailhead (East Entrance Road)', miles=3.2,
        legs=[(['Pelican Valley Trail'], [(-110.307758, 44.55899), (-110.306601, 44.560675), (-110.304802, 44.562702), (-110.302975, 44.564405), (-110.300268, 44.565502), (-110.297439, 44.566286), (-110.294251, 44.567202), (-110.290926, 44.569152), (-110.288064, 44.570147), (-110.28689, 44.570585), (-110.279741, 44.570585), (-110.275755, 44.569224), (-110.273661, 44.567313), (-110.270929, 44.567688), (-110.2675, 44.568327), (-110.264919, 44.569256), (-110.261708, 44.570532), (-110.259612, 44.572863), (-110.256461, 44.574099)])]),
    # the boardwalks are unnamed in the source, so no single loop can be picked out
    'old-faithful': dict(type='mapOnly', head='Old Faithful', pin=(-110.8281, 44.4603)),
    # no single defined trail or destination
    'lamar-valley': dict(type='mapOnly', head='Lamar Valley Trailhead', pin=(-110.165, 44.8675)),
})
