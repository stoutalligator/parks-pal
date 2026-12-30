BOXES = [(-112.26, 35.97, -111.93, 36.11), (-112.13, 36.08, -111.90, 36.24)]
RIVERS = []
LAKES = True
ROADS = True

RIM = ['Rim', 'Rim Alternate 1', 'Rim Alternate 2', 'Hermits Rest Access']

TRAILS = {
    # Turnaround at Three-Mile Resthouse.
    'bright-angel': dict(type='outAndBack', head='Bright Angel Trailhead', miles=3.0, legs=[
        (['Bright Angel'], [(-112.143699, 36.057257), (-112.13682, 36.064688)])]),
    'rim-trail': dict(type='oneWay', head='Rim Trail east end (South Kaibab Trailhead area)', miles=13.0, legs=[
        (RIM, [(-112.085474, 36.049289), (-112.143699, 36.057257), (-112.212, 36.0619)])]),
    # The South Kaibab Trail is listed by USGS as part of the Arizona Trail.
    'south-kaibab': dict(type='outAndBack', head='South Kaibab Trailhead', miles=0.9, legs=[
        (['Arizona'], [(-112.083764, 36.052985), (-112.086796, 36.06116)])]),
    # Turnaround at Santa Maria Spring.
    'hermit-trail': dict(type='outAndBack', head='Hermit Trailhead (Hermits Rest)', miles=2.5, legs=[
        (['Hermit'], [(-112.212257, 36.06065), (-112.221721, 36.062516)])]),
    'north-kaibab': dict(type='oneWay', head='North Kaibab Trailhead', miles=14.2, legs=[
        (['Arizona', 'Phantom Ranch Area', 'Cottonwood'], [(-112.056633, 36.216926), (-112.095898, 36.102496)])]),
    'widforss': dict(type='outAndBack', head='Widforss Trailhead', miles=4.9, legs=[
        (['Widforss Point'], [(-112.065063, 36.223741), (-112.086376, 36.183987)])]),
    'cape-final': dict(type='outAndBack', head='Cape Final Trailhead', miles=2.1, legs=[
        (['Cape Final'], [(-111.9357, 36.1459), (-111.908, 36.1423)])]),
    'grandview-trail': dict(type='outAndBack', head='Grandview Point', miles=3.2, legs=[
        (['Grandview'], [(-111.987704, 35.997977), (-111.975759, 36.020123)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'GRCA'
TRAILS.update({
    'shoshone-point': dict(type='outAndBack', head='Shoshone Point parking (Desert View Drive)', miles=1.0,
        legs=[(['Shoshone'], [(-112.082112, 36.051395), (-112.080405, 36.052438), (-112.079217, 36.053933), (-112.079388, 36.056052), (-112.078171, 36.057525), (-112.075892, 36.056731), (-112.074921, 36.054809), (-112.074602, 36.053523)])]),
})
