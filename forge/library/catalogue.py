"""The list of creatures. A creature is a function that returns a finished Creature; its line here says what it is."""
LIBRARY = {}
def creature(key, name, theme, family, level, build, examine, size=1, attack=None, style="crush", scale=128, light=(12, 22), **more):
    def note(make):
        assert key not in LIBRARY, key
        LIBRARY[key] = dict(key=key, name=name, theme=theme, family=family, level=level, build=build, examine=examine, size=size, attack=attack, style=style, scale=scale, light=light, make=make, **more); return make
    return note
