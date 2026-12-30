# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-135.922, 58.421, -135.773, 58.527)]
RIVERS = []
LAKES = True
ROADS = False
SEA = True
RELIEF = 150
UNIT = 'GLBA'

TRAILS = {
    'bartlett-lake': dict(type='outAndBack', head='Bartlett Cove (Glacier Bay Lodge area)', miles=2.0,
        legs=[(['Bartlett Lake Trail'], [(-135.80806, 58.480259), (-135.808178, 58.482372), (-135.807093, 58.484544), (-135.806352, 58.486738), (-135.805995, 58.48902), (-135.805519, 58.491249), (-135.804173, 58.493106), (-135.802945, 58.494568), (-135.804339, 58.495191), (-135.807047, 58.494815), (-135.807117, 58.496622), (-135.809652, 58.495587), (-135.812767, 58.494155), (-135.815933, 58.492665), (-135.818443, 58.491254), (-135.819814, 58.489242), (-135.820365, 58.487017), (-135.821073, 58.484839), (-135.821717, 58.482821), (-135.822887, 58.480778), (-135.825805, 58.479474), (-135.826393, 58.477447), (-135.828678, 58.475743), (-135.831208, 58.47442), (-135.834509, 58.473181), (-135.837435, 58.471638), (-135.839971, 58.470058), (-135.842338, 58.46822), (-135.844687, 58.466584), (-135.847594, 58.465021), (-135.849683, 58.463211), (-135.85231, 58.461513), (-135.855063, 58.461753), (-135.858332, 58.46073), (-135.858927, 58.460627)])]),
    'bartlett-river': dict(type='outAndBack', head='Bartlett River trailhead (Gustavus Road)', miles=1.5,
        legs=[(['Bartlett River Trail'], [(-135.868922, 58.45416), (-135.866444, 58.455206), (-135.865092, 58.457009), (-135.862773, 58.458592), (-135.860383, 58.460085), (-135.858299, 58.461674), (-135.85672, 58.463349), (-135.856486, 58.465151), (-135.855005, 58.467024), (-135.854922, 58.468982), (-135.85223, 58.470139), (-135.849748, 58.471022)])]),
    'forest': dict(type='loop', head='Glacier Bay Lodge', miles=1.0,
        legs=[(['Forest Trail'], [(-135.883889, 58.453117), (-135.883478, 58.451688), (-135.886289, 58.450842), (-135.889539, 58.451609), (-135.891531, 58.452124), (-135.888539, 58.45129), (-135.88542, 58.450934), (-135.882849, 58.452228), (-135.883889, 58.453117)])]),
    'tlingit': dict(type='outAndBack', head='Glacier Bay Lodge', miles=0.5,
        legs=[(['Tlingit Trail'], [(-135.873995, 58.454418), (-135.875321, 58.456312), (-135.879115, 58.455693), (-135.883238, 58.454996), (-135.88578, 58.454558)])]),
    # no matching line in any source
    'bartlett-cove-loop': dict(type='mapOnly', head='Bartlett Cove Loop', pin=(-135.878, 58.4548)),
    # no matching line in any source
    'rainforest-trail': dict(type='mapOnly', head='Rainforest Trail', pin=(-135.884, 58.455)),
    # no matching line in any source
    'forest-loop-extension': dict(type='mapOnly', head='Bartlett River Beach Route', pin=(-135.848, 58.47)),
    # no matching line in any source
    'point-gustavus': dict(type='mapOnly', head='Point Gustavus Beach Walk', pin=(-135.918, 58.378)),
}
