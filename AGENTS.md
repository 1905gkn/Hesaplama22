# RAFEX değişiklik denetimi

RAFEX'in kodunu değiştirdikten sonra ve kullanıcıya işin tamamlandığını bildirmeden önce, mümkünse yayından önce, bağımsız bir regresyon ajanı çalıştır. Ajanı değişiklik yapan kişiden bağımsız bir inceleyici olarak görevlendir. Ajan dosya düzenlemez, gerçek proje kaydetmez ve yayın yapmaz.

Ajana değişikliğin kapsamını, karşılaştırılacak commit'i ve ilgili test projesini ver. Değişiklik öncesi ile sonrasını aynı koşullarda karşılaştırsın. İlgili mevcut testleri çalıştırsın ve tarayıcı testi gerekliyse normal kullanıcı akışını izlesin.

- Serbest yerleşim değişikliklerinde 144 / AMBİENT veya eşdeğer büyük bir test alanında seçim, çoklu seçim, kaydırma, yakınlaştırma ve sürükleme akışlarını kontrol etsin. Çoğaltma veya kaydetme içeren testlerde yalıtılmış veri kullansın.
- 3D değişikliklerinde ortak 3D ve müşteri görünümünde yakın, orta ve uzak mesafeyi, hareketli ve sabit kamerayı, kalite seçimini ve alanlar arası geçişi denetlesin. Performans değişikliklerinde aynı sahnenin üçgen sayısı ve etkileşim süresini karşılaştırsın.
- Proje verisi veya çıktı değişikliklerinde ilgili akışı kayıttan yeniden açma ve çıktı üzerinden denetlesin. Görüntü, ürün adedi ve ölçülerin tutarlılığını kontrol etsin.

Raporunda her bulgu için etkilenen kullanıcı akışını, tekrar adımlarını ve kanıtı yazsın. Geçen kontrolleri ve doğrulanamayan senaryoları ayrı ayrı kaydetsin. Açık bir regresyon bulunursa bunu yayın öncesi ana ajana bildir. Ana ajan düzeltmeden sonra ilgili kontrolü tekrar çalıştırır.
