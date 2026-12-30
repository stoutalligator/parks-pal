BOXES = [(-110.87, 43.63, -110.69, 43.84)]
RIVERS = ['Cascade Creek', 'Death Canyon Creek', 'Cottonwood Creek', 'Taggart Creek', 'Leigh Canyon']
LAKES = True
ROADS = True

DOCK = 'Jenny Lake West Boat Dock'
DOCK_PT = (-110.7457, 43.7657)
CANYON = ['Cascade Canyon', 'Inspiration Point', 'South Cascade Creek', 'North Cascade Creek', 'Boat Dock', 'Jenny Lake Loop']
FORKS = (-110.81692, 43.76451)
DEATH = (-110.78127, 43.65597)
CABIN = (-110.83109, 43.66421)

TRAILS = {
    'jenny-lake': dict(type='loop', head='South Jenny Lake', miles=7.1, legs=[
        (['Jenny Lake Loop', 'South Jenny Lake Walkways', 'S Jenny Lake Trails', 'S Jenny Lake Parking Walkways', 'S Jenny Lake Walkways'],
         [(-110.72652, 43.75149), (-110.7454, 43.76484), (-110.72737, 43.78408), (-110.71763, 43.77021), (-110.72366, 43.75365), (-110.72652, 43.75149)])]),
    'hidden-falls': dict(type='outAndBack', head=DOCK, miles=1.0, legs=[(CANYON, [DOCK_PT, (-110.7543, 43.76705)])]),
    'taggart-lake': dict(type='outAndBack', head='Taggart Lake Trailhead', miles=1.5, legs=[
        (['Taggart Lake Loop Trail'], [(-110.73551, 43.69397), (-110.7515, 43.70084)])]),
    'cascade-canyon': dict(type='outAndBack', head=DOCK, miles=4.5, legs=[(CANYON, [DOCK_PT, FORKS])]),
    'string-lake': dict(type='loop', head='String Lake Trailhead', miles=3.4, legs=[
        (['String Lake Loop Trail', 'String Lake Trail', 'String Lake Loop', 'Jenny Lake Loop'],
         [(-110.72737, 43.78408), (-110.73159, 43.78901), (-110.72561, 43.7924), (-110.7291, 43.79732), (-110.73823, 43.79635),
          (-110.73059, 43.78169), (-110.72737, 43.78408)])]),
    'lake-solitude': dict(type='outAndBack', head=DOCK, miles=7.5, legs=[
        (CANYON, [DOCK_PT, FORKS]), (['North Fork Cascade Canyon Trail', 'Lake Solitude Trail'], [FORKS, (-110.843, 43.7944)])]),
    'death-canyon': dict(type='outAndBack', head='Death Canyon Trailhead', miles=4.3, legs=[
        (['Death Canyon TH Spur Trail', 'Valley Trail', 'Death Canyon Trail'], [DEATH, (-110.80501, 43.65499), (-110.8385, 43.6661)])]),
    'leigh-lake': dict(type='outAndBack', head='String Lake (Leigh Lake) Trailhead', miles=1.85, legs=[
        (['String Lake Trail', 'String Lake Loop Trail'], [(-110.73159, 43.78901), (-110.72561, 43.7924), (-110.72857, 43.79717)]),
        (['Leigh Lake Trail'], [(-110.72857, 43.79717), (-110.71979, 43.807679)])]),
    'static-peak': dict(type='outAndBack', head='Death Canyon Trailhead', miles=7.75, legs=[
        (['Death Canyon TH Spur Trail', 'Valley Trail', 'Death Canyon Trail'], [DEATH, (-110.80501, 43.65499), CABIN]),
        (['Alaska Basin Trail'], [CABIN, (-110.818822, 43.678916)])]),
}
