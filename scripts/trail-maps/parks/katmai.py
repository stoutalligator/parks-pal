# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-155.877, 58.521, -155.748, 58.602), (-155.426, 58.321, -155.345, 58.415)]
RIVERS = []
LAKES = True
ROADS = False
SEA = True
RELIEF = 150
UNIT = 'KATM'

TRAILS = {
    # no trail of this name; only short camp paths
    'brooks-camp-nature': dict(type='mapOnly', head='Brooks Camp', pin=(-155.778, 58.555)),
    'brooks-falls': dict(type='outAndBack', head='Brooks Camp', miles=0.6,
        legs=[(['Brooks Falls Trail', 'Falls Platform/Boardwalk/Ripples Platform'], [(-155.781928, 58.550865), (-155.785636, 58.551196), (-155.788918, 58.552062), (-155.792099, 58.552894), (-155.791891, 58.554793)])]),
    'dumpling-mountain': dict(type='outAndBack', head='Brooks Camp Campground', miles=2.25,
        legs=[(['Dumpling Mountain Trail'], [(-155.777816, 58.560541), (-155.779776, 58.56239), (-155.782098, 58.56379), (-155.781127, 58.565405), (-155.783453, 58.566741), (-155.786791, 58.567588), (-155.79028, 58.568022), (-155.793649, 58.568889), (-155.797035, 58.569092), (-155.799706, 58.569654), (-155.802141, 58.571094), (-155.805884, 58.571105), (-155.809777, 58.571655), (-155.813889, 58.571833), (-155.817895, 58.571709), (-155.821876, 58.57169), (-155.82576, 58.57114), (-155.82976, 58.570747), (-155.833847, 58.570826), (-155.837735, 58.571614), (-155.841421, 58.572071), (-155.845252, 58.57161), (-155.847275, 58.571701)])]),
    # source stops short of the walk (0.3 mi)
    'margot-creek': dict(type='mapOnly', head='Margot Creek Trail', pin=(-155.7, 58.52)),
    'ukak-falls': dict(type='outAndBack', head='Valley Road turnout near Three Forks', miles=0.75,
        legs=[(['Ukak Falls Trail'], [(-155.392324, 58.385317), (-155.390039, 58.383913), (-155.387219, 58.382389), (-155.386703, 58.380373), (-155.384756, 58.37874), (-155.383062, 58.376848), (-155.382007, 58.375989)])]),
    # no defined trail
    'river-lake': dict(type='mapOnly', head='River Lake Trail', pin=(-155.78, 58.557)),
    # water-access route, no line
    'fures-cabin': dict(type='mapOnly', head="Fure's Cabin Trail", pin=(-155.53, 58.53)),
    'valley-ten-thousand-smokes': dict(type='outAndBack', head='Three Forks Overlook (Robert F. Griggs Visitor Center)', miles=1.75,
        legs=[(['Windy Creek Trail'], [(-155.395699, 58.36581), (-155.39583, 58.363913), (-155.393858, 58.362154), (-155.3915, 58.360332), (-155.387892, 58.359133), (-155.383959, 58.357613), (-155.382402, 58.355145), (-155.381695, 58.352611), (-155.378583, 58.352303), (-155.375343, 58.350897)])]),
}
