AI CHESS LAB — ANDROID PROJECT

Это Android Studio проект-оболочка. Внутри приложения открываются локальные файлы интерфейса из assets/www.

КАК ПОЛУЧИТЬ APK:
1. Установи Android Studio на компьютер.
2. Распакуй архив.
3. Открой в Android Studio папку AI_Chess_Lab_Android (именно папку проекта).
4. Дождись Gradle Sync. Если Android Studio предложит установить Android SDK Platform 35 и Build Tools — согласись.
5. В меню Build выбери Build Bundle(s) / APK(s) → Build APK(s).
6. После успешной сборки нажми Locate в уведомлении Android Studio. APK будет в app/build/outputs/apk/debug/app-debug.apk.
7. Перенеси APK на Android-телефон и установи его. Для установки может потребоваться разрешить установку приложений из выбранного файлового менеджера.

ВАЖНО:
- Для загрузки Stockfish требуется интернет: engine-worker.js загружает Stockfish.js/WASM с jsDelivr.
- Это первая сборка-оболочка; APK здесь не был скомпилирован или протестирован, потому что среда создания не содержит Android SDK/Gradle.
- WebView и браузерные движки Android могут по-разному ограничивать Web Workers, загружаемые из file://. Если Stockfish не запустится внутри собранного APK, понадобится следующая итерация: локально упаковать файлы Stockfish WASM и настроить Android WebView через WebViewAssetLoader/HTTPS origin.
- Проект использует Android Gradle Plugin 8.7.3 и compileSdk 35.


АЛЬТЕРНАТИВА: ОБЛАЧНАЯ СБОРКА APK (НЕ НУЖЕН ANDROID SDK НА ТВОЁМ ПК)
В архив добавлен .github/workflows/build-apk.yml.
1. Создай пустой репозиторий на GitHub и загрузи туда содержимое этой папки.
2. Открой вкладку Actions репозитория.
3. Дождись workflow "Build Android APK".
4. В завершившемся запуске скачай artifact "AI-Chess-Lab-debug-apk" — внутри будет app-debug.apk.
Сборка выполняется на серверах GitHub, а не на твоём компьютере. Для первой загрузки проекта на GitHub всё равно понадобится интернет.
