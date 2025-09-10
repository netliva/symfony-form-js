import 'jquery-typeahead';
import 'jquery-typeahead/src/jquery.typeahead.scss';

(function($) {
    'use strict';

    $.fn.netlivaSuggestiveText = function(settings) {
        const $input = this;
        const config = $input.data('config') || {};
        const options = {
            suggestions: config.suggestions || [],
            minLength: config.min_length || 2,
            maxSuggestions: config.max_suggestions || 10,
            allowNewValues: config.allow_new_values !== false,
            placeholder: config.placeholder || '',
            noResultsText: config.no_results_text ,
            ...settings
        };
        if (options.allowNewValues && options.noResultsText === "Öneri bulunamadı") {
            options.noResultsText = '';
        }

        // Typeahead konfigürasyonu
        const typeaheadConfig = {
            input: '#' + $input.attr('id'),
            hint: true,
            highlight: true,
            minLength: options.minLength,
            order: null,
            dynamic: false, // Statik veri kullanıyoruz
            delay: 100, // Daha hızlı yanıt
            backdrop: { "background-color": "#fff" },
            template: '{{value}}',
            emptyTemplate: options.noResultsText,
            source: {
                suggestive: {
                    display: ['value'],
                    data: options.suggestions.map(item => ({
                        value: item,
                        key: item
                    }))
                }
            },
            callback: {
                onInit: function(node, items) {
                    // Input placeholder'ını ayarla
                    $input.attr('placeholder', options.placeholder);
                },
                onSearch: function(node, query) {
                    // Arama başladığında
                    if (query.length < options.minLength) {
                        return false;
                    }
                },
                onResult: function(node, query, result, resultCount, resultCountPerGroup) {
                    // Sonuç bulunduğunda
                    if (resultCount === 0 && options.allowNewValues) {
                        // Eğer sonuç yoksa ve yeni değerlere izin veriliyorsa
                        // "Yeni değer ekle" seçeneği göster
                        return [{
                            value: query,
                            key: query,
                            isNew: true,
                            display: `"${query}" - Yeni değer ekle`
                        }];
                    }
                    return result;
                },
                onClickAfter: function(node, a, item, event) {
                    // Seçim yapıldığında
                    if (item.isNew && options.allowNewValues) {
                        // Yeni değer seçildiğinde
                        $input.val(item.value);
                        $input.trigger('netliva:suggestive-text:new-value', [item.value]);
                    } else {
                        // Mevcut değer seçildiğinde
                        $input.val(item.value);
                        $input.trigger('netliva:suggestive-text:existing-value', [item]);
                    }
                    
                    // Form değişikliğini tetikle
                    $input.trigger('change');
                },
                onCancel: function() {
                    // İptal edildiğinde
                    $input.trigger('netliva:suggestive-text:cancel');
                }
            }
        };

        // Typeahead'ı başlat
        const typeahead = $input.typeahead(typeaheadConfig);

        // Yeni değer ekleme eventi
        $input.on('netliva:suggestive-text:new-value', function(event, value) {
            // Bu event'i dinleyerek yeni değeri veritabanına ekleyebilirsiniz
            console.log('Yeni değer eklendi:', value);
        });

        // Mevcut değer seçimi eventi
        $input.on('netliva:suggestive-text:existing-value', function(event, item) {
            console.log('Mevcut değer seçildi:', item);
        });

        // İptal eventi
        $input.on('netliva:suggestive-text:cancel', function() {
            console.log('Seçim iptal edildi');
        });

        return $input;
    };

    // Otomatik başlatma fonksiyonu
    function init() {
        $('[netliva_suggestive_text_widget]').each(function() {
            if ($(this).attr('netliva_suggestive_text_widget') !== 'OK') {
                $(this).attr('netliva_suggestive_text_widget', 'OK');
                $(this).netlivaSuggestiveText();
            }
        });
    }

    // Event listener'lar
    $(document).ajaxComplete(init);
    $(document).on('netliva:collectionNewItem', init);
    $(document).ready(init);

})(jQuery);
