BOXES = [(-83.62, 35.53, -83.36, 35.71), (-83.95, 35.57, -83.85, 35.63)]
RIVERS = ['West Prong Little Pigeon River', 'Walker Camp Prong', 'LeConte Creek', 'Roaring Fork', 'Abrams Creek', 'Alum Cave Creek', 'Laurel Branch']
LAKES = True
ROADS = True

TRAILS = {
    'charlies-bunion': dict(type='outAndBack', head='Newfound Gap', miles=4.05, legs=[
        (['Appalachian Trail'], [(-83.42527, 35.6112), (-83.374675, 35.637719)])]),
    'laurel-falls': dict(type='outAndBack', head='Laurel Falls Trailhead (Little River Road)', miles=1.3, legs=[
        (['Laurel Falls Trail'], [(-83.58053, 35.67197), (-83.59308, 35.67718)])]),
    'alum-cave': dict(type='outAndBack', head='Alum Cave Trailhead (Newfound Gap Road)', miles=2.2, legs=[
        (['Alum Cave Trail', 'Alum Cave trailhead'], [(-83.45153, 35.62954), (-83.445717, 35.638848)])]),
    'rainbow-falls': dict(type='outAndBack', head='Rainbow Falls Trailhead (Cherokee Orchard)', miles=2.7, legs=[
        (['Rainbow Falls Trail'], [(-83.48649, 35.67505), (-83.464472, 35.661505)])]),
    'trillium-gap': dict(type='oneWay', head='Trillium Gap Trailhead (Roaring Fork)', miles=6.7, legs=[
        (['Trillium Gap Trail'], [(-83.46266, 35.68025), (-83.43293, 35.67391), (-83.44054, 35.65411)])]),
    'chimney-tops': dict(type='outAndBack', head='Chimney Tops Trailhead (Newfound Gap Road)', miles=1.9, legs=[
        (['Chimney Tops Trail'], [(-83.46975, 35.63543), (-83.47773, 35.6294)])]),
    'abrams-falls': dict(type='outAndBack', head='Abrams Falls Trailhead (Cades Cove)', miles=2.5, legs=[
        (['Abrams Falls Trail'], [(-83.85286, 35.59132), (-83.879624, 35.610163)])]),
    'andrews-bald': dict(type='outAndBack', head='Forney Ridge Trailhead (Clingmans Dome parking)', miles=1.8, legs=[
        (['Kuwohi Trail', 'Forney Ridge Trail'], [(-83.49672, 35.55665), (-83.49751, 35.55784), (-83.495182, 35.538351)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'GRSM'
TRAILS.update({
    'clingmans-dome': dict(type='outAndBack', head='Forney Ridge parking (Kuwohi)', miles=0.5,
        legs=[(['Kuwohi Trail'], [(-83.497508, 35.557842), (-83.496268, 35.556975), (-83.496094, 35.558741), (-83.49734, 35.560569), (-83.49933, 35.562022), (-83.498375, 35.562857)])]),
})
