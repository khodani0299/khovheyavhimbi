/* Khovhe Yavhimbi – site behaviour (no dependencies) */
(function () {
	'use strict';

	var $ = function (s, c) { return (c || document).querySelector(s); };
	var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

	function bindPageTransitions() {
		var loader = $('#k-page-loader');
		if (!loader) return;

		var navigating = false;
		document.addEventListener('click', function (e) {
			if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			if (!e.target || typeof e.target.closest !== 'function') return;

			var link = e.target.closest('a[href]');
			if (!link || link.hasAttribute('download')) return;
			var target = link.getAttribute('target');
			if (target && target.toLowerCase() !== '_self') return;

			var destination;
			try {
				destination = new URL(link.href, window.location.href);
			} catch (error) {
				return;
			}
			if (destination.origin !== window.location.origin) return;

			function canonicalPath(path) {
				if (path === '/index.html') return '/';
				return path.replace(/\/+$/, '') || '/';
			}
			if (canonicalPath(destination.pathname) === canonicalPath(window.location.pathname)) return;

			e.preventDefault();
			if (navigating) return;
			navigating = true;
			loader.classList.add('is-active');
			loader.setAttribute('aria-hidden', 'false');

			var delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220;
			window.setTimeout(function () { window.location.assign(destination.href); }, delay);
		});
	}

	function init() {
		bindPageTransitions();

		/* ---------- Header ---------- */
		var header = $('.k-header');
		var burger = $('#k-burger');
		function closeMenu() {
			if (!header || !burger) return;
			header.classList.remove('menu-open');
			burger.setAttribute('aria-expanded', 'false');
			burger.setAttribute('aria-label', 'Open menu');
			$$('#k-nav details').forEach(function (item) { item.open = false; });
		}
		if (header && burger) {
			function onScroll() { header.classList.toggle('is-solid', window.scrollY > 40); }
			onScroll();
			window.addEventListener('scroll', onScroll, { passive: true });
			burger.addEventListener('click', function () {
				var open = header.classList.toggle('menu-open');
				burger.setAttribute('aria-expanded', String(open));
				burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
			});
			$$('#k-nav a').forEach(function (a) { a.addEventListener('click', closeMenu); });
		}

		/* ---------- About hero video ---------- */
		var heroVideo = $('#about-background-video');
		var heroVideoButton = $('.k-about-hero__play');
		if (heroVideo && heroVideoButton) {
			var playIcon = $('.k-about-hero__play-icon', heroVideoButton);
			var pauseIcon = $('.k-about-hero__pause-icon', heroVideoButton);
			var videoStatus = $('#about-video-status');

			function setVideoPlaying(playing) {
				heroVideoButton.setAttribute('aria-pressed', String(playing));
				heroVideoButton.setAttribute('aria-label', playing ? 'Pause background video' : 'Play background video');
				playIcon.hidden = playing;
				pauseIcon.hidden = !playing;
			}

			heroVideo.addEventListener('play', function () { setVideoPlaying(true); });
			heroVideo.addEventListener('pause', function () { setVideoPlaying(false); });
			heroVideo.addEventListener('error', function () {
				var error = heroVideo.error;
				console.error('Could not load the About page background video.', error);
				videoStatus.textContent = 'The background video could not be loaded.';
			});
			heroVideoButton.addEventListener('click', function () {
				if (!heroVideo.paused) {
					heroVideo.pause();
					return;
				}

				var playRequest = heroVideo.play();
				if (playRequest && typeof playRequest.catch === 'function') {
					playRequest.catch(function (error) {
						console.error('Could not play the About page background video.', error);
						videoStatus.textContent = 'The background video could not start. Please try again.';
					});
				}
			});
		}

		/* ---------- Reveal on scroll ---------- */
		var reveals = $$('.k-reveal');
		if ('IntersectionObserver' in window) {
			var io = new IntersectionObserver(function (entries) {
				entries.forEach(function (e) {
					if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
				});
			}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
			reveals.forEach(function (el) { io.observe(el); });
		} else {
			reveals.forEach(function (el) { el.classList.add('is-in'); });
		}

		/* ---------- Quote form ---------- */
		var form = $('#quote-form');
		if (form) {
			var fields = $$('input[required],select[required]', form);
			var dateEl = $('#f-date', form);
			var serviceEl = $('#f-service', form);
			var packageEl = $('#f-package', form);
			var addonEl = $('#f-addon', form);
			var button = $('#quote-submit', form);
			var submitText = button.textContent;
			var now = new Date();
			dateEl.min = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

			var picnicPackages = ['Couple Picnic', 'Family Picnic', 'Group Picnic'];
			var hikingPackages = [
				'Hiking to Meditation Area and Rock Flowing Water only',
				'Hiking to Meditation Area and Rock Flowing Water only, with coffee break',
				'Hiking to Meditation Area, Rock Flowing Water and Matalelani, back to Camp Site, with coffee break'
			];
			var packageNames = Array.prototype.map.call(packageEl.options, function (option) { return option.value; });

			function serviceForPackage(packageName) {
				if (picnicPackages.indexOf(packageName) !== -1) return 'Picnic';
				if (hikingPackages.indexOf(packageName) !== -1) return 'Hike';
				return 'Camping stay';
			}

			try {
				var params = new URLSearchParams(window.location.search);
				var serviceParam = params.get('service');
				var packageParam = params.get('package');
				var addonParam = params.get('addon');
				if (['Picnic', 'Hike', 'Camping stay'].indexOf(serviceParam) !== -1) {
					serviceEl.value = serviceParam;
				}
				if (packageNames.indexOf(packageParam) !== -1) {
					packageEl.value = packageParam;
					if (packageParam !== 'Not sure yet') serviceEl.value = serviceForPackage(packageParam);
				}
				if (Array.prototype.some.call(addonEl.options, function (option) { return option.value === addonParam; })) {
					addonEl.value = addonParam;
				}
			} catch (e) {
				console.warn('Could not read the preselected quote service.', e);
			}

			function validateField(field) {
				var message = '';
				var value = field.value.trim();
				if (!value) {
					message = 'This field is required.';
				} else if (field.type === 'email' && !field.validity.valid) {
					message = 'Enter a valid email address.';
				} else if (field.type === 'tel' && !/^(?:\+27|0)[1-9]\d{8}$/.test(value.replace(/[()\s-]/g, ''))) {
					message = 'Enter a valid South African phone number.';
				} else if (field.type === 'number' && (!Number.isInteger(Number(value)) || Number(value) < 1)) {
					message = 'Enter a whole number of 1 or more.';
				} else if (field.type === 'date' && value < dateEl.min) {
					message = 'Choose today or a future date.';
				}

				var error = $('#' + field.id + '-error', form);
				error.textContent = message;
				field.setAttribute('aria-invalid', message ? 'true' : 'false');
				return !message;
			}

			fields.forEach(function (field) {
				field.addEventListener('input', function () {
					if (field.getAttribute('aria-invalid') === 'true') validateField(field);
				});
				field.addEventListener('change', function () {
					if (field.getAttribute('aria-invalid') === 'true') validateField(field);
				});
			});

			packageEl.addEventListener('change', function () {
				if (packageEl.value !== 'Not sure yet') {
					serviceEl.value = serviceForPackage(packageEl.value);
					if (serviceEl.getAttribute('aria-invalid') === 'true') validateField(serviceEl);
				}
			});

			$$('[data-service][data-package]').forEach(function (link) {
				link.addEventListener('click', function () {
					var service = link.getAttribute('data-service');
					var packageName = link.getAttribute('data-package');
					var addonName = link.getAttribute('data-addon');
					if (['Picnic', 'Hike', 'Camping stay'].indexOf(service) !== -1) serviceEl.value = service;
					if (packageNames.indexOf(packageName) !== -1) packageEl.value = packageName;
					if (addonName && Array.prototype.some.call(addonEl.options, function (option) { return option.value === addonName; })) {
						addonEl.value = addonName;
					}
					if (packageEl.getAttribute('aria-invalid') === 'true') validateField(packageEl);
					if (serviceEl.getAttribute('aria-invalid') === 'true') validateField(serviceEl);
				});
			});

			form.addEventListener('submit', function (e) {
				var firstInvalid = null;
				fields.forEach(function (field) {
					if (!validateField(field) && !firstInvalid) firstInvalid = field;
				});
				if (firstInvalid) {
					e.preventDefault();
					firstInvalid.focus();
					return;
				}
				button.disabled = true;
				button.textContent = 'Sending…';
			});
			window.addEventListener('pageshow', function () {
				button.disabled = false;
				button.textContent = submitText;
			});
		}

		/* ---------- Home booking bar ---------- */
		var booking = $('#home-booking');
		if (booking) {
			var bookingDate = $('#hb-date', booking);
			var people = $('#hb-people', booking);
			var today = new Date();
			bookingDate.min = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
			function markDate() { bookingDate.classList.toggle('has-value', !!bookingDate.value); }
			bookingDate.addEventListener('input', markDate);
			bookingDate.addEventListener('change', markDate);
			markDate();

			$$('[data-step]', booking).forEach(function (stepButton) {
				stepButton.addEventListener('click', function () {
					var current = parseInt(people.value, 10) || 1;
					var next = current + Number(stepButton.getAttribute('data-step'));
					people.value = Math.min(Math.max(next, Number(people.min) || 1), Number(people.max) || 99);
				});
			});

			booking.addEventListener('submit', function () {
				/* Leave out empty or invalid values so the quote form starts clean. */
				if (!bookingDate.value || bookingDate.value < bookingDate.min) bookingDate.disabled = true;
				var count = parseInt(people.value, 10);
				if (!(count >= 1)) people.disabled = true;
			});
			window.addEventListener('pageshow', function () {
				bookingDate.disabled = false;
				people.disabled = false;
			});
		}

		/* ---------- Split-panel photo carousels ---------- */
		var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		$$('[data-carousel]').forEach(function (carousel) {
			var slides = $$('img', carousel);
			if (slides.length < 2) return;
			var index = 0;
			var timer = null;
			var dots = document.createElement('div');
			dots.className = 'k-split__dots';

			function show(next) {
				index = (next + slides.length) % slides.length;
				slides.forEach(function (slide, i) {
					slide.classList.toggle('is-active', i === index);
					slide.setAttribute('aria-hidden', String(i !== index));
				});
				$$('button', dots).forEach(function (dot, i) {
					dot.setAttribute('aria-current', String(i === index));
				});
			}
			function stop() { window.clearInterval(timer); timer = null; }
			function start() {
				if (reduceMotion || timer) return;
				timer = window.setInterval(function () { show(index + 1); }, 6000);
			}

			slides.forEach(function (slide, i) {
				var dot = document.createElement('button');
				dot.type = 'button';
				dot.setAttribute('aria-label', 'Show photo ' + (i + 1) + ' of ' + slides.length);
				dot.addEventListener('click', function () { stop(); show(i); });
				dots.appendChild(dot);
			});
			carousel.appendChild(dots);
			show(0);

			carousel.addEventListener('mouseenter', stop);
			carousel.addEventListener('mouseleave', start);
			carousel.addEventListener('focusin', stop);
			if ('IntersectionObserver' in window) {
				new IntersectionObserver(function (entries) {
					entries[0].isIntersecting ? start() : stop();
				}).observe(carousel);
			} else {
				start();
			}
		});

		/* ---------- Lightbox ---------- */
		var lb = $('#k-lightbox');
		if (lb) {
			var lbImg = $('img', lb);
			var lbClose = $('.k-lightbox__close', lb);
			var lastTrigger = null;
			function closeLb() {
				if (lb.hidden) return;
				lb.hidden = true;
				document.body.style.overflow = '';
				if (lastTrigger) lastTrigger.focus();
			}
			$$('.k-gallery button[data-full]').forEach(function (b) {
				b.addEventListener('click', function () {
					lastTrigger = b;
					lbImg.src = b.getAttribute('data-full');
					lbImg.alt = $('img', b).alt;
					lb.hidden = false;
					document.body.style.overflow = 'hidden';
					if (lbClose) lbClose.focus();
				});
			});
			lb.addEventListener('click', function (e) {
				if (e.target === lb) closeLb();
			});
			if (lbClose) lbClose.addEventListener('click', closeLb);
			lb.addEventListener('keydown', function (e) {
				if (e.key !== 'Tab' || !lbClose) return;
				e.preventDefault();
				lbClose.focus();
			});
			document.addEventListener('keydown', function (e) {
				if (e.key === 'Escape') { closeLb(); closeMenu(); }
			});
		}

		/* ---------- Placeholders & footer ---------- */
		$$('a[data-placeholder]').forEach(function (a) {
			a.addEventListener('click', function (e) { e.preventDefault(); });
			a.style.opacity = '.45';
		});
		var yr = $('#yr');
		if (yr) yr.textContent = new Date().getFullYear();
	}

	/* Wait for header/footer partials, then wire up the page */
	var ready = window.siteReady || Promise.resolve();
	ready.then(init).catch(init);
})();
