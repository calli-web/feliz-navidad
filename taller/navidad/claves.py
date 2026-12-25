"""Contraseñas fáciles de escribir y difíciles de adivinar."""
import secrets

PALABRAS = """
abeto abrigo aldea alegre amigo ancla arena arroz aurora avena azul barco barro bosque brisa brote bufanda
cacao camino campo canela canto carta casita cedro cielo cima clavel cobre cometa copa coral corona
cuento danza dorado dulce eco espiga estrella faro farol fiesta flauta flor fogata fresa fruta fuego galleta
gato girasol gorro grillo guitarra harina helado hiedra hoja horno huerto isla jardin jazmin joya koala lago
lana lazo leche libro limon lirio llave lluvia lobo loma lucero luna maceta madera maiz mango manta mapa mar
marea menta mesa miel mimbre molino monte mora musgo nardo nido nieve nogal nube nuez ola oliva olmo orilla
oso palma palta pan papel parque patio pera perla pino piedra pinta planta plata playa pluma pomelo
prado puente puerto quena quinua rama raton reno rio roble roca rocio romero rosa rubi sabor salvia sauce
selva semilla sendero sol sombra tambor taza tejado tierra tigre tomate torre trebol trigo trineo tronco
tucan tulipan turron uva vainilla valle vela velero verano viento viola volcan yate zafiro zorro
""".split()


def nueva() -> str:
    """Dos palabras y cuatro números, por ejemplo: pino-luna-4827."""
    a, b = secrets.SystemRandom().sample(PALABRAS, 2)
    return f"{a}-{b}-{secrets.randbelow(9000) + 1000}"
