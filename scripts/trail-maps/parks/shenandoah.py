BOXES = [(-78.45, 38.50, -78.26, 38.67), (-78.49, 38.43, -78.44, 38.47), (-78.76, 38.20, -78.72, 38.24)]
RIVERS = ['Hogcamp Branch', 'Rose River', 'Cedar Run', 'Whiteoak Run', 'Robinson River']
LAKES = True
ROADS = True

OLD_RAG_PARKING = (-78.287679, 38.571041)
GAP = (-78.38660, 38.55597)

TRAILS = {
    # From the Nethers lot: up the Ridge Trail, down the Saddle Trail, back on the fire road and Ridge Access Trail.
    'old-rag': dict(type='loop', head='Old Rag Parking (Nethers)', miles=9.4, legs=[
        (['osm:Old Rag Access Trail', 'osm:Ridge trail', 'osm:'], [OLD_RAG_PARKING, (-78.293532, 38.570873), (-78.300451, 38.565587)]),
        (['Ridge Trail', 'Saddle Trail'], [(-78.300356, 38.565604), (-78.314543, 38.551626), (-78.329797, 38.553591)]),
        ('roads', [(-78.329278, 38.553852), (-78.300253, 38.570472)]),
        (['osm:Ridge Access Trail'], [(-78.300355, 38.570424), (-78.300451, 38.565587)]),
        (['osm:Old Rag Access Trail', 'osm:Ridge trail', 'osm:'], [(-78.300451, 38.565587), (-78.293532, 38.570873), OLD_RAG_PARKING])]),
    'dark-hollow-falls': dict(type='outAndBack', head='Dark Hollow Falls Parking (Skyline Drive mile 50.7)', miles=0.7, legs=[
        (['Dark Hollow Falls Trail'], [(-78.43085, 38.51967), (-78.423344, 38.519221)])]),
    # The Cedar Run - Whiteoak Canyon circuit.
    'whiteoak-canyon': dict(type='loop', head='Hawksbill Gap', miles=8.1, legs=[
        (['Cedar Run Trail', 'Whiteoak Canyon Trail', 'Skyland-Big Meadows Horse Trail/Whiteoak Canyon Road', 'Skyland-Big Meadows Horse Trail'],
         [GAP, (-78.35107, 38.54071), (-78.35877, 38.5606), (-78.36431, 38.56413), (-78.37677, 38.55621), GAP])]),
    'bearfence-mountain': dict(type='outAndBack', head='Bearfence Mountain Parking', miles=0.6, legs=[
        (['Bearfence Loop Trail', 'Bearfence Loop Trail - AT Cutoff'], [(-78.46697, 38.45237), (-78.46484, 38.44675)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'SHEN'
OSM = True
TRAILS.update({
    'hawksbill': dict(type='outAndBack', head='Lower Hawksbill parking (Skyline Drive)', miles=1.45, src='osm',
        legs=[(['Lower Hawksbill Trail', 'Upper Hawksbill Trail'], [(-78.393158, 38.543637), (-78.39392, 38.545521), (-78.394478, 38.547501), (-78.395068, 38.549766), (-78.39684, 38.550935), (-78.398055, 38.552687), (-78.397136, 38.55418), (-78.395267, 38.554023), (-78.393444, 38.553724), (-78.390959, 38.554024), (-78.389001, 38.554725), (-78.387043, 38.556204), (-78.386811, 38.556315)])]),
    'marys-rock': dict(type='outAndBack', head='Meadow Spring parking (Skyline Drive)', miles=1.45, src='osm',
        legs=[(['Meadow Spring Trail', 'Appalachian Trail', "Mary's Rock Lookout Trail"], [(-78.314164, 38.63787), (-78.316266, 38.638287), (-78.318945, 38.638844), (-78.319223, 38.640319), (-78.320835, 38.641677), (-78.319641, 38.643568), (-78.320249, 38.645406), (-78.318942, 38.647656), (-78.317413, 38.649219), (-78.317357, 38.650556)])]),
    'rose-river-falls': dict(type='loop', head='Fishers Gap parking (Skyline Drive mile 49.4)', miles=4.0, src='osm',
        legs=[(['Rose River Loop Trail', 'Rose River Fire Road'], [(-78.420897, 38.533522), (-78.421118, 38.53324), (-78.414219, 38.534082)]),
              (['usgs:Rose River Loop Trail'], [(-78.414238, 38.534085), (-78.422387, 38.520302)]),
              (['Rose River Fire Road'], [(-78.422592, 38.520365), (-78.421118, 38.53324), (-78.420897, 38.533522)])]),
    'stony-man': dict(type='outAndBack', head='Stony Man parking (Skyline Drive mile 41.7)', miles=0.8, src='osm',
        joins=[[(-78.37594, 38.592779), (-78.375644, 38.593072)]],
        legs=[(['Stony Man Trail', 'Stony Man Summit Trail', 'Appalachian Trail'], [(-78.376457, 38.593005), (-78.374107, 38.593298), (-78.37176, 38.594128), (-78.370338, 38.595571), (-78.372259, 38.59687), (-78.373637, 38.598482)])]),
    # source lacks the Appalachian Trail half of the summit loop
    'blackrock-summit': dict(type='mapOnly', head='Blackrock Summit parking (Skyline Drive mile 84.8)', pin=(-78.7412, 38.2184)),
})
