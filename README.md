# umh617 · Metodología de investigación I

App de aprendizaje para la asignatura 617 del Máster Universitario en Investigación Clínica y Quirúrgica (UMH). Un solo `index.html`, en español, inglés y portugués. No es una web oficial del máster.

**Abrir la app:** https://campusia-masterclinicaquirurgica.github.io/umh617/

## Qué contiene
- **Ocho laboratorios** con un mismo estudio ficticio (¿la anemia preoperatoria aumenta la infección de la herida?): predecir, experimentar, explicar y practicar.
- **Práctica de datos** con una base de 420 pacientes ficticios, distinta para cada persona: frecuencias, descriptivos, explorar, tablas cruzadas y análisis estratificado, con la sintaxis de SPSS y el código de Python, que se ejecuta en el navegador (Pyodide).
- **Mi protocolo**: los diez apartados del objetivo 25 de la guía, con descarga en Word.
- **Simulacro**: 40 preguntas en una hora; cuatro fallos restan un acierto.
- **Panel del profesorado** para corregir los textos (`labs.json`) y analizar registros anónimos.

## Autoría
- Fernando Borrás Rocher · Universidad Miguel Hernández de Elche · ORCID [0000-0002-5519-4573](https://orcid.org/0000-0002-5519-4573)
- Emilio Flores Pardo · Universidad Miguel Hernández de Elche · ORCID [0000-0001-7524-0808](https://orcid.org/0000-0001-7524-0808)
- José Antonio Quesada Rico · Universidad Miguel Hernández de Elche · ORCID [0000-0002-6947-7531](https://orcid.org/0000-0002-6947-7531)
- Concepción Carratalá Munuera · Universidad Miguel Hernández de Elche · ORCID [0000-0002-1303-6294](https://orcid.org/0000-0002-1303-6294)
- Lucy Anne Parker · Universidad Miguel Hernández de Elche · ORCID [0000-0002-2362-4057](https://orcid.org/0000-0002-2362-4057)
- María Purificación González Delgado · Universidad Miguel Hernández de Elche · ORCID [0000-0002-1192-8475](https://orcid.org/0000-0002-1192-8475)
- Javier Muriel Serrano · Universidad Miguel Hernández de Elche · ORCID [0000-0003-0048-9451](https://orcid.org/0000-0003-0048-9451)
- Dolores Marhuenda Amorós · Universidad Miguel Hernández de Elche · ORCID [0000-0002-2192-5497](https://orcid.org/0000-0002-2192-5497)
- María José Prieto Castelló · Universidad Miguel Hernández de Elche · ORCID [0000-0002-8897-5392](https://orcid.org/0000-0002-8897-5392)
- Domingo Orozco Beltrán · Universidad Miguel Hernández de Elche · ORCID [0000-0002-8231-2635](https://orcid.org/0000-0002-8231-2635)

Todos aceptan publicar su aportación con licencia MIT.

## Límites
- Los objetivos son literales de la guía; el resto de textos docentes está pendiente de revisión por el profesorado.
- La app no es SPSS ni está relacionada con IBM. Los cálculos se han contrastado con SciPy, statsmodels y PSPP, no con SPSS. PSPP no implementa `CMH`, así que esa línea de la sintaxis no se ha podido ejecutar.
- El tutor de IA se ha probado con respuestas simuladas, no con una clave real.
- No se ha probado con estudiantes: no hay datos de su efecto en el aprendizaje.
- Python necesita conexión la primera vez y descarga varias decenas de MB desde jsDelivr. El resto funciona sin conexión.

## Desarrollo
```bash
python3 build.py                          # monta index.html
node tests/retos_test.cjs                 # retos, simulacro y contenidos
python3 tests/contraste.py                # núcleo frente a SciPy y statsmodels
python3 tests/practica_test.py            # Python y sintaxis generados (necesita PSPP)
AXE=… PYODIDE=… python3 tests/smoke_test.py   # interfaz, accesibilidad, idiomas y móvil
```
Licencia MIT.
