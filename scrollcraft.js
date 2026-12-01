/* ============================================================================
   scrollcraft.js - Scroll-driven animation runtime for TVACHA CLINIC
   ----------------------------------------------------------------------------
   Clean, simple implementation that handles scroll animations and cues
   ========================================================================== */

(function() {
  'use strict';

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fineMQ = matchMedia('(hover: hover) and (pointer: fine)');
  var smallMQ = matchMedia('(max-width: 860px)');
  
  var clamp = function(x, a, b) { return x < a ? a : x > b ? b : x; };
  var clamp01 = function(x) { return clamp(x, 0, 1); };
  var smooth = function(x) { x = clamp01(x); return x * x * (3 - 2 * x); };

  // Progress bar element
  var progressBar = document.getElementById('progressBar');

  // Scroll handler
  function onScroll() {
    var scrollTop = window.scrollY;
    var docHeight = document.body.scrollHeight - window.innerHeight;
    if (docHeight > 0) {
      var scrollPercent = (scrollTop / docHeight);
      if (progressBar) {
        progressBar.style.transform = 'scaleX(' + scrollPercent.toFixed(4) + ')';
      }
    }

    // Handle staggered reveals
    var reveals = document.querySelectorAll('[data-sc-kinetic="lines"], [data-sc-kinetic="words"]');
    Array.prototype.forEach.call(reveals, function(el) {
      if (el.classList.contains('sc-in')) return;
      
      var rect = el.getBoundingClientRect();
      var visible = rect.top < window.innerHeight * 0.8 && rect.bottom > 0;
      
      if (visible) {
        el.classList.add('sc-in');
        var units = el.querySelectorAll('.sc-split__i');
        units.forEach(function(unit, i) {
          setTimeout(function() {
            if (unit) {
              unit.style.opacity = '1';
              unit.style.transform = 'none';
            }
          }, i * 80);
        });
      }
    });

    // Handle regular cues
    var cues = document.querySelectorAll('[data-sc-cue]');
    cues.forEach(function(cue) {
      var parent = cue.closest('[data-sc-act]');
      var cueStr = cue.getAttribute('data-sc-cue') || '';
      var cueVals = cueStr.trim().split(/\s+/).map(parseFloat);
      var from = cueVals[0] || 0;
      var to = cueVals[1] !== undefined && !isNaN(cueVals[1]) ? cueVals[1] : null;
      
      if (!parent) {
        // Handle elements without parent act
        var rect = cue.getBoundingClientRect();
        var visible = rect.top < window.innerHeight * 0.7 && rect.bottom > rect.height;
        if (visible) {
          cue.style.opacity = '1';
          cue.style.transform = 'none';
        } else {
          cue.style.opacity = '0';
          cue.style.transform = 'translateY(20px)';
        }
        return;
      }
      
      var parentRect = parent.getBoundingClientRect();
      var parentTop = parentRect.top;
      var parentHeight = parentRect.height;
      var vh = window.innerHeight;
      
      // Calculate progress within the parent act
      var p = clamp01((window.scrollY - parentTop + vh) / (parentHeight + vh));
      
      var visible = false;
      var progress = 0;
      
      if (to === null) {
        visible = p > from;
        progress = Math.max(0, Math.min(1, (p - from) / 0.18));
      } else {
        if (p < from) {
          visible = false;
          progress = 0;
        } else if (p > to) {
          visible = true;
          progress = 1;
        } else {
          visible = true;
          var rIn = 0.3;
          var rOut = 0.3;
          if (p < from + (to - from) * rIn) {
            progress = smooth((p - from) / ((to - from) * rIn));
          } else if (p > to - (to - from) * rOut) {
            progress = 1 - smooth((p - (to - (to - from) * rOut)) / ((to - from) * rOut));
          } else {
            progress = 1;
          }
        }
      }
      
      if (visible) {
        cue.style.opacity = '1';
        cue.style.transform = 'translateY(' + ((1 - progress) * 20) + 'px)';
      } else {
        cue.style.opacity = (progress > 0.1) ? '1' : '0';
        cue.style.transform = 'translateY(' + ((1 - progress) * 20) + 'px)';
      }
    });

    // Handle parallax elements
    var parallaxEls = document.querySelectorAll('[data-sc-parallax]');
    parallaxEls.forEach(function(el) {
      var rate = parseFloat(el.getAttribute('data-sc-parallax')) || 0;
      var y = window.scrollY;
      var rect = el.getBoundingClientRect();
      var offset = (rate * (y - rect.top)) / 3;
      el.style.transform = 'translateY(' + offset + 'px)';
    });
  }

  // Initialize
  function init() {
    // Set up scroll listener
    window.addEventListener('scroll', onScroll);
    
    // Initial trigger
    onScroll();
    
    // Handle flow reveals (once)
    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function(entries) {
        entries.forEach(function(e) {
          if (e.isIntersecting) {
            e.target.classList.add('sc-in');
            io.unobserve(e.target);
          }
        });
      }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
      
      document.querySelectorAll('[data-sc-in]').forEach(function(el) {
        io.observe(el);
      });
    }
  }

  // Mount function
  window.scrollcraft = {
    mount: function(root) {
      init();
    }
  };

  // Initialize when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();