import 'moment'
import 'moment/locale/tr'
import 'tempusdominus-bootstrap-4';
import 'tempusdominus-bootstrap-4/build/css/tempusdominus-bootstrap-4.min.css';
import '../css/datetimepicker.css';


(function( $ ) {

	// moment Türkçe gün adını önek olarak arıyor: "Cumartesi"yi "Cuma", "Pazartesi"yi "Pazar"
	// okuyup tarihle çelişki buluyor ve seçicinin kendi yazdığı metni bile geçersiz sayıyordu
	// (yalnız cumartesi ve pazartesi günlerinde). Tam ad eşleşmesi en uzun adı önce dener.
	moment.updateLocale('tr', { weekdaysParseExact: true });

	// Klavyeyle yazılabilecek ek biçimler. Görünüm biçimi ("15 Mart 2025, Cumartesi") elle
	// yazılamıyordu; kullanıcı rakamları noktalı ya da noktasız yazabilsin.
	var EK_BICIMLER = {
		"YYYY-MM-DD"       : ["DD.MM.YYYY", "D.M.YYYY", "DDMMYYYY", "DD/MM/YYYY", "DD-MM-YYYY", "YYYY-MM-DD"],
		"YYYY-MM-DD HH:mm" : ["DD.MM.YYYY HH:mm", "D.M.YYYY H:mm", "DDMMYYYY HHmm", "DD.MM.YYYY", "D.M.YYYY", "DDMMYYYY", "YYYY-MM-DD HH:mm"],
		"YYYY-MM"          : ["MM.YYYY", "M.YYYY", "MMYYYY", "YYYY-MM"],
		"HH:mm"            : ["H:mm", "HHmm", "H.mm"]
	};

	$.fn.netlivaDatetimePicker = function(settings)
	{
		let $input = this;
		let $hidden = $($input.data("element"));
		let viewFormat = $input.data('viewFormat');
		let dbFormat = $input.data('dbFormat');

		var val = $hidden.val();

		if (val)
		{
			if(viewFormat === "HH:mm") val = moment("2000-01-01 "+val);
			else val = moment(val);
		}
		else if ($input.prop("required"))
		{
			val = moment();
			$hidden.val(val.format(dbFormat));
		}

		var options = {
			locale: 'tr',
			format: viewFormat,
			extraFormats: EK_BICIMLER[dbFormat] || false,
			// Boş kutu açılınca bugünün tarihi kendiliğinden YAZILMAZ; zorunlu alan yukarıda
			// açılışta doldurulur.
			useCurrent: false,
			widgetPositioning: { horizontal: 'auto', vertical: 'bottom' },
			defaultDate : val || false,
			icons: {
				time: 'far fa-clock',
				date: 'far fa-calendar',
				up: 'fa fa-chevron-up',
				down: 'fa fa-chevron-down',
				previous: 'fa fa-chevron-left',
				next: 'fa fa-chevron-right',
				today: 'fa fa-screenshot',
				clear: 'fa fa-trash',
				close: 'fa fa-remove'
			}
		};
		// İsteğe bağlı: kaydırmalı tablo ya da pencere takvimi kesiyorsa takvim başka bir
		// kapta açılır (data-widget-parent="body"). Sınırlar: data-min-date / data-max-date
		// (veritabanı biçiminde).
		if ($input.data('widgetParent')) options.widgetParent = $input.data('widgetParent');
		if ($input.data('minDate')) options.minDate = moment($input.data('minDate'), dbFormat);
		if ($input.data('maxDate')) options.maxDate = moment($input.data('maxDate'), dbFormat);

		// Temizle (×) düğmesi: kutunun içinde sağda, yalnız kutu doluyken görünür. Zorunlu,
		// salt okunur ya da data-temizle="0" kutuda yok. Kutu (gizli değer alanı hemen
		// önündeyse onunla birlikte) bir kaba alınır; takvim de bu kaba göre yerleşir.
		var temizlenebilir = !$input.prop('required') && !$input.prop('disabled') && !$input.prop('readonly')
			&& String($input.data('temizle')) !== '0';
		var $kap = null;
		// Kopyalanmış satırda kap ve düğme hazır gelir (olaysız): önce çözülür.
		if ($input.parent().hasClass('netliva-dt-kap'))
		{
			$input.siblings('.netliva-dt-temizle').remove();
			$input.parent().children().unwrap();
		}
		if (temizlenebilir)
		{
			var $onceki = $input.prev();
			var $sarilan = $onceki.length && $onceki.is($hidden) ? $onceki.add($input) : $input;
			$sarilan.wrapAll('<span class="netliva-dt-kap"></span>');
			$kap = $input.parent();
			var enGenis = $input.css('max-width');
			if (enGenis && enGenis !== 'none') $kap.css('max-width', enGenis);
			$('<button type="button" class="netliva-dt-temizle" tabindex="-1" title="Temizle" aria-label="Tarihi temizle">&times;</button>')
				.insertAfter($input)
				.on('mousedown', function (e) { e.preventDefault(); })
				.on('click', function () {
					$input.val('').removeClass('is-invalid');
					$hidden.val('');
					$input.datetimepicker('clear');
					$input.datetimepicker('hide');
					doluMu();
				});
		}
		var doluMu = function () {
			if ($kap) $kap.toggleClass('dolu', $.trim($input.val()) !== '');
		};

		$input.datetimepicker($.extend(true, options, settings || {}));
		doluMu();
		$input.on('input change change.datetimepicker', doluMu);

		if (options.widgetParent)
		{
			// Tempus Dominus başka kapta açılan takvimin yerini kutunun kendi kabına göre
			// hesaplıyor; takvim sayfanın köşesinde açılıyordu. Kutunun hemen altına alınır.
			var yerlestir = function () {
				var picker = $input.data('datetimepicker');
				if (!picker || !picker.widget) return;
				var kap = picker.widget.offsetParent().offset() || { top: 0, left: 0 };
				var kutu = $input.offset();
				picker.widget.removeClass('top float-right').addClass('bottom').css({
					top: (kutu.top - kap.top + $input.outerHeight()) + 'px',
					left: (kutu.left - kap.left) + 'px',
					bottom: 'auto',
					right: 'auto'
				});
			};
			$input.on('show.datetimepicker', yerlestir);
			$(window).on('resize', yerlestir);
		}

		$input.on("change.datetimepicker",function (e) {
			if (e.date)
			{
				$hidden.val(moment(e.date).format(dbFormat));
				$input.removeClass('is-invalid');
			}
			else if (!$.trim($input.val()))
			{
				// Kutu boşaltıldı: değer de silinir (önceden eski tarih geri geliyordu).
				$hidden.val('');
				$input.removeClass('is-invalid');
			}
			else if (e.date === undefined)
			{
				// Kutunun kendi change olayı (yazılan metin): ek biçimlerle okunur. Metin
				// doğrudan date()'e verilmez: tarayıcının Date'i "01.04.2024"ü ay önce okur.
				var yazilan = moment($.trim($input.val()), (EK_BICIMLER[dbFormat] || []).concat([viewFormat]), 'tr');
				if (yazilan.isValid()) $input.datetimepicker('date', yazilan);
				else $input.addClass('is-invalid');
			}
		});
		// Okunamayan ya da sınır dışı yazım uyarısız geri alınmasın: kutu işaretlenir.
		$input.on("error.datetimepicker", function () {
			$input.addClass('is-invalid');
		});
		$input.on("input", function () {
			$input.removeClass('is-invalid');
		});
		$input.focus(function () {
			$input.datetimepicker("show");
			$(this).parents(".modal-body").height($(this).parents(".modal-body").height()+200);
		});
		$input.blur(function () {
			$input.datetimepicker("hide");
			$(this).parents(".modal-body").height("auto");
		});
	};

	function init()
	{

		$("[netliva_datetimepicker_widget]").each(function () {
			if ($(this).attr("netliva_datetimepicker_widget") !== "OK")
			{
				$(this).attr("netliva_datetimepicker_widget", "OK");
				$(this).netlivaDatetimePicker();
			}
		});
	}

	$(document).ajaxComplete(init);
	$(document).on("netliva:collectionNewItem",init);
	init();

})( jQuery );
