# Sistema de Diezmos PVSR

Aplicación de escritorio para la gestión de diezmos, usuarios, territorios, estadísticas y reportes (Excel/PDF).

Desarrollada con Next.js + Tauri y SQLite.

## Descargar la build de Windows

La build de Windows se genera automáticamente en GitHub Actions y se publica en la sección de Releases:

- **Última build de Windows:** https://github.com/RogelRC/pvsr/releases/tag/windows-latest
- **Todas las releases:** https://github.com/RogelRC/pvsr/releases

Descarga el instalador `.exe` (NSIS) o `.msi` y ejecútalo en Windows.

## Desarrollo

Requisitos: Node.js, Rust y los requisitos de Tauri para Windows.

```bash
npm install
npx tauri dev
```

## Compilar para Windows

```bash
npm install
npx tauri build
```

Los instaladores se generan en:

- `src-tauri/target/release/bundle/nsis/`
- `src-tauri/target/release/bundle/msi/`

## CI/CD

El workflow `.github/workflows/windows-build.yml` compila la aplicación en cada push a `main`, sube los instaladores como artefactos y actualiza la release `windows-latest`. Al crear un tag `v*` se publica una release versionada.
