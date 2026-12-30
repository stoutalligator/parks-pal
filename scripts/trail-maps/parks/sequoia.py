BOXES = [(-118.86, 36.50, -118.63, 36.63)]
RIVERS = ['Marble Fork Kaweah River', 'Middle Fork Kaweah River', 'Kaweah River']
LAKES = True
ROADS = True

WOLVERTON = (-118.73437, 36.59662)
HUMP = (-118.70925, 36.59675)
SHERMAN = (-118.74986, 36.58456)

TRAILS = {
    'congress': dict(type='loop', head='General Sherman Tree Parking', miles=2.9, legs=[
        (['Congress', 'Alta', 'Sherman Tree'], [SHERMAN, (-118.75047, 36.581), (-118.75193, 36.57767), (-118.75199, 36.57408),
                                               (-118.74973, 36.57294), (-118.75374, 36.57331), (-118.75205, 36.57781), (-118.75047, 36.581), SHERMAN])]),
    'moro-rock': dict(type='outAndBack', head='Moro Rock', miles=0.25, legs=[
        (['Moro Rock'], [(-118.76558, 36.54677), (-118.76505, 36.54414)])]),
    'tokopah-falls': dict(type='outAndBack', head='Lodgepole (Marble Fork bridge)', miles=1.9, legs=[
        (['Tokapah Falls'], [(-118.72276, 36.60513), (-118.69458, 36.61145)])]),
    'alta-peak': dict(type='outAndBack', head='Wolverton Trailhead', miles=6.9, legs=[
        (['Panther Gap-Lakes', 'Panther Gap', 'Alta-Panther Gap', 'Alta Meadow/Peak', 'Alta Peak'],
         [WOLVERTON, (-118.71002, 36.5929), (-118.70558, 36.58442), (-118.6641, 36.59106)])]),
    'heather-lake': dict(type='outAndBack', head='Wolverton Trailhead', miles=4.3, legs=[
        (['Panther Gap-Lakes', 'Watchtower', 'Lakes'], [WOLVERTON, HUMP, (-118.69064, 36.60166), (-118.686629, 36.602181)])]),
    'marble-falls': dict(type='outAndBack', head='Potwisha Campground', miles=3.7, legs=[
        (['Marble Falls', 'Marble Fork'], [(-118.80116, 36.51786), (-118.79519, 36.54902)])]),
    'little-baldy': dict(type='outAndBack', head='Little Baldy Saddle', miles=1.7, legs=[
        (['Little Baldy'], [(-118.8092, 36.62012), (-118.80451, 36.61451)])]),
}

# ---- Added from the all-parks pass ----
UNIT = 'SEQU'
TRAILS.update({
    'crescent-meadow': dict(type='loop', head='Crescent Meadow parking', miles=1.5, src='osm',
        legs=[(['*'], [(-118.748, 36.5532), (-118.7474, 36.5597), (-118.7517, 36.5595), (-118.748, 36.5532)])]),
})
