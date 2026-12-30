# type, trailhead, miles = the app figure from trailhead to turnaround (or whole loop / one way), used only as a check.
# legs = (trail names in the source, waypoints as (lng, lat)) joined end to end. mapOnly = terrain and a dot, no line.
BOXES = [(-81.097, 37.801, -81.032, 37.878), (-81.108, 38.012, -81.015, 38.093), (-81.14, 37.93, -81.065, 37.99)]
RIVERS = []
LAKES = True
ROADS = False
RELIEF = 150
UNIT = 'NERI'

TRAILS = {
    'castle-rock': dict(type='outAndBack', head='Grandview', miles=0.5,
        legs=[(['Castle Rock Trail'], [(-81.061732, 37.830818), (-81.063382, 37.832292), (-81.064452, 37.833738), (-81.064965, 37.83521), (-81.065746, 37.835504)])]),
    'diamond-point': dict(type='outAndBack', head='Fern Creek Trailhead (Lansing-Edmond Road)', miles=1.0,
        legs=[(['Endless Wall Trail'], [(-81.056886, 38.063092), (-81.058518, 38.063041), (-81.059752, 38.062437), (-81.06008, 38.061218), (-81.060642, 38.060013), (-81.060645, 38.059067), (-81.060824, 38.058118), (-81.061459, 38.057565), (-81.062606, 38.056866), (-81.06226, 38.055981), (-81.061091, 38.05533), (-81.060893, 38.054501), (-81.059874, 38.053826), (-81.05938, 38.053798)])]),
    'endless-wall': dict(type='oneWay', head='Fern Creek Trailhead (Lansing-Edmond Road)', miles=2.4,
        legs=[(['Endless Wall Trail'], [(-81.056886, 38.063092), (-81.059474, 38.062714), (-81.060197, 38.060769), (-81.060601, 38.058894), (-81.061788, 38.057432), (-81.062101, 38.055947), (-81.060827, 38.054346), (-81.058691, 38.054398), (-81.056356, 38.055387), (-81.054028, 38.056229), (-81.051545, 38.05696), (-81.04905, 38.056832), (-81.04647, 38.057074), (-81.045468, 38.057847), (-81.047293, 38.059148), (-81.049063, 38.059582)])]),
    'grandview-rim': dict(type='outAndBack', head='Grandview Main Overlook', miles=1.6,
        legs=[(['Grandview Rim Trail', 'Grandview Walkways'], [(-81.062424, 37.84803), (-81.063989, 37.846511), (-81.065018, 37.844464), (-81.066292, 37.842658), (-81.066775, 37.840671), (-81.066495, 37.838577), (-81.066803, 37.836372), (-81.065371, 37.834526), (-81.064579, 37.83252), (-81.062685, 37.83092), (-81.063524, 37.831272)])]),
    'kaymoor': dict(type='outAndBack', head='Kaymoor Top (Kaymoor No. 1 Road)', miles=1.0,
        legs=[(['Kaymoor Miners Trail'], [(-81.067615, 38.045211), (-81.066453, 38.044141), (-81.06602, 38.045557), (-81.06546, 38.046834), (-81.064651, 38.047841), (-81.063333, 38.048548)])]),
    'long-point': dict(type='outAndBack', head='Long Point Trailhead (Newton Road)', miles=1.6,
        legs=[(['Long Point Trail'], [(-81.078143, 38.041732), (-81.076718, 38.043416), (-81.07571, 38.045318), (-81.074512, 38.046842), (-81.075976, 38.048657), (-81.0751, 38.050659), (-81.075538, 38.052476), (-81.077004, 38.053711), (-81.076257, 38.055673), (-81.076562, 38.05753), (-81.077318, 38.05948), (-81.077409, 38.059659)])]),
    # no trail line under this name
    'fern-creek': dict(type='mapOnly', head='Fern Creek Trail', pin=(-81.07, 38.063)),
    # no matching hiking line
    'cunard-arrowhead': dict(type='mapOnly', head='Cunard-Arrowhead Trail', pin=(-81.05, 38.0)),
    # renamed Rend Trail
    'thurmond-minden': dict(type='outAndBack', head='Minden Trailhead', miles=3.4,
        legs=[(['Rend Trail'], [(-81.108976, 37.975773), (-81.079396, 37.951726), (-81.087803, 37.94358)])]),
}
