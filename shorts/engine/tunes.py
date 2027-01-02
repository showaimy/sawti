"""Nursery tunes old enough to belong to everyone, written as scale steps, with their chords.

Only melodies published before 1930 are here, from tradition and never from a recording or a modern arrangement. Do not add one from
memory of a video: "The Wheels on the Bus", "Five Little Ducks", "If You're Happy and You Know It", "Baby Shark" and the like have
owners or unclear ones. New words of our own on these tunes are welcome.

A phrase: "notes" are steps of the major scale with a length in beats ("5:2", no length is 1), "," an octave lower, "'" an octave higher,
"0" a rest, "|" only for the eye. "pickup": the beats at the start that come before the bar. "beats": the length from its first bar to the next
phrase. "chords" fill those beats. "swing" tunes are counted in quavers, three to a beat of the foot.
"""

TWINKLE = [
    dict(notes="1 1 5 5 | 6 6 5:2", beats=8, chords="I:4 IV:2 I:2"),
    dict(notes="4 4 3 3 | 2 2 1:2", beats=8, chords="IV:2 I:2 V:2 I:2"),
    dict(notes="5 5 4 4 | 3 3 2:2", beats=8, chords="I:2 IV:2 I:2 V:2"),
    dict(notes="5 5 4 4 | 3 3 2:2", beats=8, chords="I:2 IV:2 I:2 V:2"),
    dict(notes="1 1 5 5 | 6 6 5:2", beats=8, chords="I:4 IV:2 I:2"),
    dict(notes="4 4 3 3 | 2 2 1:2", beats=8, chords="IV:2 I:2 V:2 I:2"),
]

TUNES = {
    "twinkle": dict(name="Ah! vous dirai-je, maman (1761); words of \"The Star\", Jane Taylor (1806)", bar=4, phrases=TWINKLE),
    "abc": dict(name="The Alphabet Song (Boston, 1835)", bar=4, phrases=[
        TWINKLE[0],  # A B C D E F G
        dict(notes="4 4 3 3 | 2:.5 2:.5 2:.5 2:.5 1:2", beats=8, chords="IV:2 I:2 V:2 I:2"),  # H I J K L M N O P
        dict(notes="5 5 4:2 | 3 3 2:2", beats=8, chords="I:2 IV:2 I:2 V:2"),  # Q R S, T U V
        dict(notes="5:.5 5:.5 5 4:2 | 3 3 2:2", beats=8, chords="I:2 IV:2 I:2 V:2"),  # [[W|dou-ble you]] X, Y and Z
        TWINKLE[4], TWINKLE[5]]),
    "baa-baa": dict(name="Baa, Baa, Black Sheep (about 1744)", bar=4, phrases=[
        dict(notes="1 1 5 5 | 6:.5 6:.5 6:.5 6:.5 5:2", beats=8, chords="I:4 IV:2 I:2"),  # Baa baa black sheep, have you an-y wool?
        dict(notes="4 4 3 3 | 2 2 1:2", beats=8, chords="IV:2 I:2 V:2 I:2"),  # Yes sir, yes sir, three bags full
        dict(notes="5 5:.5 5:.5 4 4 | 3 3:.5 3:.5 2:2", beats=8, chords="I:2 IV:2 I:2 V:2"),  # One for the mas-ter, one for the dame
        dict(notes="5 5:.5 5:.5 4:.5 4:.5 4:.5 4:.5 | 3 3:.5 3:.5 2:2", beats=8, chords="I:2 IV:2 I:2 V:2"),  # One for the lit-tle boy who lives down the lane
    ]),
    "old-macdonald": dict(name="Old MacDonald Had a Farm (in print 1917)", bar=4, phrases=[
        dict(notes="1 1 1 5, | 6, 6, 5,:2", beats=8, chords="I:4 IV:2 I:2"),  # Old Mac-Don-ald had a farm
        dict(notes="3 3 2 2 | 1:3", beats=8, chords="I:2 V:2 I:4"),  # E I E I O
        dict(notes="5, | 1 1 1 5, | 6, 6, 5,:2", pickup=1, beats=8, chords="I:4 IV:2 I:2"),  # And on that farm he had a cow
        dict(notes="3 3 2 2 | 1:3", beats=8, chords="I:2 V:2 I:4"),  # E I E I O
        dict(notes="5,:.5 5,:.5 | 1 1 1 5,:.5 5,:.5 | 1 1 1:2", pickup=1, beats=8, chords="I:8"),  # With a moo moo here and a moo moo there
        dict(notes="1:.5 1:.5 1 1:.5 1:.5 1 | 1:.5 1:.5 1:.5 1:.5 1 1", beats=8, chords="I:8"),  # Here a moo, there a moo, ev-ery-where a moo moo
        dict(notes="1 1 1 5, | 6, 6, 5,:2", beats=8, chords="I:4 IV:2 I:2"),
        dict(notes="3 3 2 2 | 1:3", beats=8, chords="I:2 V:2 I:4"),
    ]),
    "row-your-boat": dict(name="Row, Row, Row Your Boat (1852; this tune 1881)", bar=6, swing=True, phrases=[
        dict(notes="1:3 1:3 | 1:2 2:1 3:3", beats=12, chords="I:12"),  # Row, row, row your boat
        dict(notes="3:2 2:1 3:2 4:1 | 5:6", beats=12, chords="I:12"),  # Gent-ly down the stream
        dict(notes="1':1 1':1 1':1 5:1 5:1 5:1 | 3:1 3:1 3:1 1:1 1:1 1:1", beats=12, chords="I:12"),  # Mer-ri-ly, mer-ri-ly, mer-ri-ly, mer-ri-ly
        dict(notes="5:2 4:1 3:2 2:1 | 1:5", beats=12, chords="V:6 I:6"),  # Life is but a dream
    ]),
    "mary-lamb": dict(name="Mary Had a Little Lamb (1830; this tune 1868)", bar=4, phrases=[
        dict(notes="3 2 1 2 | 3 3 3:2", beats=8, chords="I:8"),  # Ma-ry had a lit-tle lamb
        dict(notes="2 2 2:2 | 3 5 5:2", beats=8, chords="V:4 I:4"),  # lit-tle lamb, lit-tle lamb
        dict(notes="3 2 1 2 | 3 3 3 3", beats=8, chords="I:8"),  # Ma-ry had a lit-tle lamb, its
        dict(notes="2 2 3 2 | 1:3", beats=8, chords="V:4 I:4"),  # fleece was white as snow
    ]),
    "london-bridge": dict(name="London Bridge Is Falling Down (about 1744; this tune 1879)", bar=4, phrases=[
        dict(notes="5:1.5 6:.5 5 4 | 3 4 5:2", beats=8, chords="I:8"),  # Lon-don Bridge is fall-ing down
        dict(notes="2 3 4:2 | 3 4 5:2", beats=8, chords="V:4 I:4"),  # fall-ing down, fall-ing down
        dict(notes="5:1.5 6:.5 5 4 | 3 4 5:2", beats=8, chords="I:8"),
        dict(notes="2:2 5:2 | 3 1:3", beats=8, chords="V:4 I:4"),  # my fair la-dy
    ]),
    "are-you-sleeping": dict(name="Frere Jacques (about 1780)", bar=4, phrases=[
        dict(notes="1 2 3 1 | 1 2 3 1", beats=8, chords="I:8"),  # Are you sleep-ing, are you sleep-ing
        dict(notes="3 4 5:2 | 3 4 5:2", beats=8, chords="I:8"),  # Bro-ther John, Bro-ther John
        dict(notes="5:.5 6:.5 5:.5 4:.5 3 1 | 5:.5 6:.5 5:.5 4:.5 3 1", beats=8, chords="I:8"),  # Morn-ing bells are ring-ing, morn-ing bells are ring-ing
        dict(notes="1 5, 1:2 | 1 5, 1:2", beats=8, chords="I:1 V:1 I:2 I:1 V:1 I:2"),  # Ding ding dong, ding ding dong
    ]),
    "hot-cross-buns": dict(name="Hot Cross Buns (1798)", bar=4, phrases=[
        dict(notes="3 2 1:2 | 3 2 1:2", beats=8, chords="I:1 V:1 I:2 I:1 V:1 I:2"),
        dict(notes="1:.5 1:.5 1:.5 1:.5 2:.5 2:.5 2:.5 2:.5 | 3 2 1:2", beats=8, chords="I:2 V:2 I:1 V:1 I:2"),
    ]),
    "jingle-bells": dict(name="Jingle Bells, chorus (James Pierpont, 1857)", bar=4, phrases=[
        dict(notes="3 3 3:2 | 3 3 3:2", beats=8, chords="I:8"),  # Jin-gle bells, jin-gle bells
        dict(notes="3 5 1:1.5 2:.5 | 3:3", beats=8, chords="I:8"),  # jin-gle all the way
        dict(notes="4 4 4:1.5 4:.5 | 4 3 3 3:.5 3:.5", beats=8, chords="IV:4 I:4"),  # Oh what fun it is to ride in a
        dict(notes="3 2 2 3 | 2:2 5:2", beats=8, chords="II:4 V:4"),  # one horse o-pen sleigh, hey!
        dict(notes="3 3 3:2 | 3 3 3:2", beats=8, chords="I:8"),
        dict(notes="3 5 1:1.5 2:.5 | 3:3", beats=8, chords="I:8"),
        dict(notes="4 4 4:1.5 4:.5 | 4 3 3 3:.5 3:.5", beats=8, chords="IV:4 I:4"),
        dict(notes="5 5 4 2 | 1:3", beats=8, chords="V:4 I:4"),
    ]),
}
