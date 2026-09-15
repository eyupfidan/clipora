# Clipora iOS

Clipora'nın SwiftUI ve SwiftData ile hazırlanmış yerel iPhone/iPad uygulamasıdır. Xcode'da `Clipora.xcodeproj` dosyasını açın, bir geliştirme takımı seçin ve iOS 17+ simülatöründe çalıştırın.

## Özellikler

- Grid/liste not panosu, arama, sabitleme, arşiv ve çöp kutusu
- Etiket oluşturma, sıralama, silme ve etikete göre filtreleme
- Renkli metin notları ve kontrol listeleri
- PhotosPicker ile en fazla 6 görsel, Files ile en fazla 10 ek dosya
- Günlük kayıtları, tarih başına tek kayıt ve aylık gruplama
- Açık/koyu/sistem teması ile Türkçe ve İngilizce arayüz
- SwiftData ile tamamen cihaz içi kalıcılık
- iPhone ve iPad desteği

## Sunucu bağlantısı

Next.js backend mobil JSON API'si `https://clipora.eyupfidan.com/api/mobile` adresinde kullanılmak üzere hazırlanmıştır. Token tabanlı giriş, kayıt, notlar, etiketler, günlük, medya ve iş ilanı uç noktaları web uygulamasıyla aynı PostgreSQL veritabanını kullanır.

## Doğrulama

```bash
xcodebuild -project Clipora.xcodeproj -scheme Clipora -destination 'platform=iOS Simulator,name=iPhone 17' test
```

Uygulama ikonu için `Resources/Assets.xcassets/AppIcon.appiconset` içine Xcode'un beklediği boyutlarda görseller eklenmelidir.
