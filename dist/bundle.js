var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key2, value) => key2 in obj ? __defProp(obj, key2, { enumerable: true, configurable: true, writable: true, value }) : obj[key2] = value;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key2 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key2) && key2 !== except)
        __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __publicField = (obj, key2, value) => __defNormalProp(obj, typeof key2 !== "symbol" ? key2 + "" : key2, value);

// node_modules/howler/dist/howler.js
var require_howler = __commonJS({
  "node_modules/howler/dist/howler.js"(exports) {
    (function() {
      "use strict";
      var HowlerGlobal2 = function() {
        this.init();
      };
      HowlerGlobal2.prototype = {
        /**
         * Initialize the global Howler object.
         * @return {Howler}
         */
        init: function() {
          var self = this || Howler3;
          self._counter = 1e3;
          self._html5AudioPool = [];
          self.html5PoolSize = 10;
          self._codecs = {};
          self._howls = [];
          self._muted = false;
          self._volume = 1;
          self._canPlayEvent = "canplaythrough";
          self._navigator = typeof window !== "undefined" && window.navigator ? window.navigator : null;
          self.masterGain = null;
          self.noAudio = false;
          self.usingWebAudio = true;
          self.autoSuspend = true;
          self.ctx = null;
          self.autoUnlock = true;
          self._setup();
          return self;
        },
        /**
         * Get/set the global volume for all sounds.
         * @param  {Float} vol Volume from 0.0 to 1.0.
         * @return {Howler/Float}     Returns self or current volume.
         */
        volume: function(vol) {
          var self = this || Howler3;
          vol = parseFloat(vol);
          if (!self.ctx) {
            setupAudioContext();
          }
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            self._volume = vol;
            if (self._muted) {
              return self;
            }
            if (self.usingWebAudio) {
              self.masterGain.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node) {
                    sound._node.volume = sound._volume * vol;
                  }
                }
              }
            }
            return self;
          }
          return self._volume;
        },
        /**
         * Handle muting and unmuting globally.
         * @param  {Boolean} muted Is muted or not.
         */
        mute: function(muted) {
          var self = this || Howler3;
          if (!self.ctx) {
            setupAudioContext();
          }
          self._muted = muted;
          if (self.usingWebAudio) {
            self.masterGain.gain.setValueAtTime(muted ? 0 : self._volume, Howler3.ctx.currentTime);
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (!self._howls[i]._webAudio) {
              var ids = self._howls[i]._getSoundIds();
              for (var j = 0; j < ids.length; j++) {
                var sound = self._howls[i]._soundById(ids[j]);
                if (sound && sound._node) {
                  sound._node.muted = muted ? true : sound._muted;
                }
              }
            }
          }
          return self;
        },
        /**
         * Handle stopping all sounds globally.
         */
        stop: function() {
          var self = this || Howler3;
          for (var i = 0; i < self._howls.length; i++) {
            self._howls[i].stop();
          }
          return self;
        },
        /**
         * Unload and destroy all currently loaded Howl objects.
         * @return {Howler}
         */
        unload: function() {
          var self = this || Howler3;
          for (var i = self._howls.length - 1; i >= 0; i--) {
            self._howls[i].unload();
          }
          if (self.usingWebAudio && self.ctx && typeof self.ctx.close !== "undefined") {
            self.ctx.close();
            self.ctx = null;
            setupAudioContext();
          }
          return self;
        },
        /**
         * Check for codec support of specific extension.
         * @param  {String} ext Audio file extention.
         * @return {Boolean}
         */
        codecs: function(ext) {
          return (this || Howler3)._codecs[ext.replace(/^x-/, "")];
        },
        /**
         * Setup various state values for global tracking.
         * @return {Howler}
         */
        _setup: function() {
          var self = this || Howler3;
          self.state = self.ctx ? self.ctx.state || "suspended" : "suspended";
          self._autoSuspend();
          if (!self.usingWebAudio) {
            if (typeof Audio !== "undefined") {
              try {
                var test = new Audio();
                if (typeof test.oncanplaythrough === "undefined") {
                  self._canPlayEvent = "canplay";
                }
              } catch (e) {
                self.noAudio = true;
              }
            } else {
              self.noAudio = true;
            }
          }
          try {
            var test = new Audio();
            if (test.muted) {
              self.noAudio = true;
            }
          } catch (e) {
          }
          if (!self.noAudio) {
            self._setupCodecs();
          }
          return self;
        },
        /**
         * Check for browser support for various codecs and cache the results.
         * @return {Howler}
         */
        _setupCodecs: function() {
          var self = this || Howler3;
          var audioTest = null;
          try {
            audioTest = typeof Audio !== "undefined" ? new Audio() : null;
          } catch (err) {
            return self;
          }
          if (!audioTest || typeof audioTest.canPlayType !== "function") {
            return self;
          }
          var mpegTest = audioTest.canPlayType("audio/mpeg;").replace(/^no$/, "");
          var ua = self._navigator ? self._navigator.userAgent : "";
          var checkOpera = ua.match(/OPR\/(\d+)/g);
          var isOldOpera = checkOpera && parseInt(checkOpera[0].split("/")[1], 10) < 33;
          var checkSafari = ua.indexOf("Safari") !== -1 && ua.indexOf("Chrome") === -1;
          var safariVersion = ua.match(/Version\/(.*?) /);
          var isOldSafari = checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15;
          self._codecs = {
            mp3: !!(!isOldOpera && (mpegTest || audioTest.canPlayType("audio/mp3;").replace(/^no$/, ""))),
            mpeg: !!mpegTest,
            opus: !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, ""),
            ogg: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            oga: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            wav: !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType("audio/wav")).replace(/^no$/, ""),
            aac: !!audioTest.canPlayType("audio/aac;").replace(/^no$/, ""),
            caf: !!audioTest.canPlayType("audio/x-caf;").replace(/^no$/, ""),
            m4a: !!(audioTest.canPlayType("audio/x-m4a;") || audioTest.canPlayType("audio/m4a;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            m4b: !!(audioTest.canPlayType("audio/x-m4b;") || audioTest.canPlayType("audio/m4b;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            mp4: !!(audioTest.canPlayType("audio/x-mp4;") || audioTest.canPlayType("audio/mp4;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            weba: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            webm: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            dolby: !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, ""),
            flac: !!(audioTest.canPlayType("audio/x-flac;") || audioTest.canPlayType("audio/flac;")).replace(/^no$/, "")
          };
          return self;
        },
        /**
         * Some browsers/devices will only allow audio to be played after a user interaction.
         * Attempt to automatically unlock audio on the first user interaction.
         * Concept from: http://paulbakaus.com/tutorials/html5/web-audio-on-ios/
         * @return {Howler}
         */
        _unlockAudio: function() {
          var self = this || Howler3;
          if (self._audioUnlocked || !self.ctx) {
            return;
          }
          self._audioUnlocked = false;
          self.autoUnlock = false;
          if (!self._mobileUnloaded && self.ctx.sampleRate !== 44100) {
            self._mobileUnloaded = true;
            self.unload();
          }
          self._scratchBuffer = self.ctx.createBuffer(1, 1, 22050);
          var unlock = function(e) {
            while (self._html5AudioPool.length < self.html5PoolSize) {
              try {
                var audioNode = new Audio();
                audioNode._unlocked = true;
                self._releaseHtml5Audio(audioNode);
              } catch (e2) {
                self.noAudio = true;
                break;
              }
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node && !sound._node._unlocked) {
                    sound._node._unlocked = true;
                    sound._node.load();
                  }
                }
              }
            }
            self._autoResume();
            var source = self.ctx.createBufferSource();
            source.buffer = self._scratchBuffer;
            source.connect(self.ctx.destination);
            if (typeof source.start === "undefined") {
              source.noteOn(0);
            } else {
              source.start(0);
            }
            if (typeof self.ctx.resume === "function") {
              self.ctx.resume();
            }
            source.onended = function() {
              source.disconnect(0);
              self._audioUnlocked = true;
              document.removeEventListener("touchstart", unlock, true);
              document.removeEventListener("touchend", unlock, true);
              document.removeEventListener("click", unlock, true);
              document.removeEventListener("keydown", unlock, true);
              for (var i2 = 0; i2 < self._howls.length; i2++) {
                self._howls[i2]._emit("unlock");
              }
            };
          };
          document.addEventListener("touchstart", unlock, true);
          document.addEventListener("touchend", unlock, true);
          document.addEventListener("click", unlock, true);
          document.addEventListener("keydown", unlock, true);
          return self;
        },
        /**
         * Get an unlocked HTML5 Audio object from the pool. If none are left,
         * return a new Audio object and throw a warning.
         * @return {Audio} HTML5 Audio object.
         */
        _obtainHtml5Audio: function() {
          var self = this || Howler3;
          if (self._html5AudioPool.length) {
            return self._html5AudioPool.pop();
          }
          var testPlay = new Audio().play();
          if (testPlay && typeof Promise !== "undefined" && (testPlay instanceof Promise || typeof testPlay.then === "function")) {
            testPlay.catch(function() {
              console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.");
            });
          }
          return new Audio();
        },
        /**
         * Return an activated HTML5 Audio object to the pool.
         * @return {Howler}
         */
        _releaseHtml5Audio: function(audio) {
          var self = this || Howler3;
          if (audio._unlocked) {
            self._html5AudioPool.push(audio);
          }
          return self;
        },
        /**
         * Automatically suspend the Web Audio AudioContext after no sound has played for 30 seconds.
         * This saves processing/energy and fixes various browser-specific bugs with audio getting stuck.
         * @return {Howler}
         */
        _autoSuspend: function() {
          var self = this;
          if (!self.autoSuspend || !self.ctx || typeof self.ctx.suspend === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (self._howls[i]._webAudio) {
              for (var j = 0; j < self._howls[i]._sounds.length; j++) {
                if (!self._howls[i]._sounds[j]._paused) {
                  return self;
                }
              }
            }
          }
          if (self._suspendTimer) {
            clearTimeout(self._suspendTimer);
          }
          self._suspendTimer = setTimeout(function() {
            if (!self.autoSuspend) {
              return;
            }
            self._suspendTimer = null;
            self.state = "suspending";
            var handleSuspension = function() {
              self.state = "suspended";
              if (self._resumeAfterSuspend) {
                delete self._resumeAfterSuspend;
                self._autoResume();
              }
            };
            self.ctx.suspend().then(handleSuspension, handleSuspension);
          }, 3e4);
          return self;
        },
        /**
         * Automatically resume the Web Audio AudioContext when a new sound is played.
         * @return {Howler}
         */
        _autoResume: function() {
          var self = this;
          if (!self.ctx || typeof self.ctx.resume === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          if (self.state === "running" && self.ctx.state !== "interrupted" && self._suspendTimer) {
            clearTimeout(self._suspendTimer);
            self._suspendTimer = null;
          } else if (self.state === "suspended" || self.state === "running" && self.ctx.state === "interrupted") {
            self.ctx.resume().then(function() {
              self.state = "running";
              for (var i = 0; i < self._howls.length; i++) {
                self._howls[i]._emit("resume");
              }
            });
            if (self._suspendTimer) {
              clearTimeout(self._suspendTimer);
              self._suspendTimer = null;
            }
          } else if (self.state === "suspending") {
            self._resumeAfterSuspend = true;
          }
          return self;
        }
      };
      var Howler3 = new HowlerGlobal2();
      var Howl3 = function(o) {
        var self = this;
        if (!o.src || o.src.length === 0) {
          console.error("An array of source files must be passed with any new Howl.");
          return;
        }
        self.init(o);
      };
      Howl3.prototype = {
        /**
         * Initialize a new Howl group object.
         * @param  {Object} o Passed in properties for this group.
         * @return {Howl}
         */
        init: function(o) {
          var self = this;
          if (!Howler3.ctx) {
            setupAudioContext();
          }
          self._autoplay = o.autoplay || false;
          self._format = typeof o.format !== "string" ? o.format : [o.format];
          self._html5 = o.html5 || false;
          self._muted = o.mute || false;
          self._loop = o.loop || false;
          self._pool = o.pool || 5;
          self._preload = typeof o.preload === "boolean" || o.preload === "metadata" ? o.preload : true;
          self._rate = o.rate || 1;
          self._sprite = o.sprite || {};
          self._src = typeof o.src !== "string" ? o.src : [o.src];
          self._volume = o.volume !== void 0 ? o.volume : 1;
          self._xhr = {
            method: o.xhr && o.xhr.method ? o.xhr.method : "GET",
            headers: o.xhr && o.xhr.headers ? o.xhr.headers : null,
            withCredentials: o.xhr && o.xhr.withCredentials ? o.xhr.withCredentials : false
          };
          self._duration = 0;
          self._state = "unloaded";
          self._sounds = [];
          self._endTimers = {};
          self._queue = [];
          self._playLock = false;
          self._onend = o.onend ? [{ fn: o.onend }] : [];
          self._onfade = o.onfade ? [{ fn: o.onfade }] : [];
          self._onload = o.onload ? [{ fn: o.onload }] : [];
          self._onloaderror = o.onloaderror ? [{ fn: o.onloaderror }] : [];
          self._onplayerror = o.onplayerror ? [{ fn: o.onplayerror }] : [];
          self._onpause = o.onpause ? [{ fn: o.onpause }] : [];
          self._onplay = o.onplay ? [{ fn: o.onplay }] : [];
          self._onstop = o.onstop ? [{ fn: o.onstop }] : [];
          self._onmute = o.onmute ? [{ fn: o.onmute }] : [];
          self._onvolume = o.onvolume ? [{ fn: o.onvolume }] : [];
          self._onrate = o.onrate ? [{ fn: o.onrate }] : [];
          self._onseek = o.onseek ? [{ fn: o.onseek }] : [];
          self._onunlock = o.onunlock ? [{ fn: o.onunlock }] : [];
          self._onresume = [];
          self._webAudio = Howler3.usingWebAudio && !self._html5;
          if (typeof Howler3.ctx !== "undefined" && Howler3.ctx && Howler3.autoUnlock) {
            Howler3._unlockAudio();
          }
          Howler3._howls.push(self);
          if (self._autoplay) {
            self._queue.push({
              event: "play",
              action: function() {
                self.play();
              }
            });
          }
          if (self._preload && self._preload !== "none") {
            self.load();
          }
          return self;
        },
        /**
         * Load the audio file.
         * @return {Howler}
         */
        load: function() {
          var self = this;
          var url = null;
          if (Howler3.noAudio) {
            self._emit("loaderror", null, "No audio support.");
            return;
          }
          if (typeof self._src === "string") {
            self._src = [self._src];
          }
          for (var i = 0; i < self._src.length; i++) {
            var ext, str;
            if (self._format && self._format[i]) {
              ext = self._format[i];
            } else {
              str = self._src[i];
              if (typeof str !== "string") {
                self._emit("loaderror", null, "Non-string found in selected audio sources - ignoring.");
                continue;
              }
              ext = /^data:audio\/([^;,]+);/i.exec(str);
              if (!ext) {
                ext = /\.([^.]+)$/.exec(str.split("?", 1)[0]);
              }
              if (ext) {
                ext = ext[1].toLowerCase();
              }
            }
            if (!ext) {
              console.warn('No file extension was found. Consider using the "format" property or specify an extension.');
            }
            if (ext && Howler3.codecs(ext)) {
              url = self._src[i];
              break;
            }
          }
          if (!url) {
            self._emit("loaderror", null, "No codec support for selected audio sources.");
            return;
          }
          self._src = url;
          self._state = "loading";
          if (window.location.protocol === "https:" && url.slice(0, 5) === "http:") {
            self._html5 = true;
            self._webAudio = false;
          }
          new Sound2(self);
          if (self._webAudio) {
            loadBuffer(self);
          }
          return self;
        },
        /**
         * Play a sound or resume previous playback.
         * @param  {String/Number} sprite   Sprite name for sprite playback or sound id to continue previous.
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Number}          Sound ID.
         */
        play: function(sprite, internal) {
          var self = this;
          var id = null;
          if (typeof sprite === "number") {
            id = sprite;
            sprite = null;
          } else if (typeof sprite === "string" && self._state === "loaded" && !self._sprite[sprite]) {
            return null;
          } else if (typeof sprite === "undefined") {
            sprite = "__default";
            if (!self._playLock) {
              var num = 0;
              for (var i = 0; i < self._sounds.length; i++) {
                if (self._sounds[i]._paused && !self._sounds[i]._ended) {
                  num++;
                  id = self._sounds[i]._id;
                }
              }
              if (num === 1) {
                sprite = null;
              } else {
                id = null;
              }
            }
          }
          var sound = id ? self._soundById(id) : self._inactiveSound();
          if (!sound) {
            return null;
          }
          if (id && !sprite) {
            sprite = sound._sprite || "__default";
          }
          if (self._state !== "loaded") {
            sound._sprite = sprite;
            sound._ended = false;
            var soundId = sound._id;
            self._queue.push({
              event: "play",
              action: function() {
                self.play(soundId);
              }
            });
            return soundId;
          }
          if (id && !sound._paused) {
            if (!internal) {
              self._loadQueue("play");
            }
            return sound._id;
          }
          if (self._webAudio) {
            Howler3._autoResume();
          }
          var seek = Math.max(0, sound._seek > 0 ? sound._seek : self._sprite[sprite][0] / 1e3);
          var duration = Math.max(0, (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3 - seek);
          var timeout = duration * 1e3 / Math.abs(sound._rate);
          var start = self._sprite[sprite][0] / 1e3;
          var stop = (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3;
          sound._sprite = sprite;
          sound._ended = false;
          var setParams = function() {
            sound._paused = false;
            sound._seek = seek;
            sound._start = start;
            sound._stop = stop;
            sound._loop = !!(sound._loop || self._sprite[sprite][2]);
          };
          if (seek >= stop) {
            self._ended(sound);
            return;
          }
          var node = sound._node;
          if (self._webAudio) {
            var playWebAudio = function() {
              self._playLock = false;
              setParams();
              self._refreshBuffer(sound);
              var vol = sound._muted || self._muted ? 0 : sound._volume;
              node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
              sound._playStart = Howler3.ctx.currentTime;
              if (typeof node.bufferSource.start === "undefined") {
                sound._loop ? node.bufferSource.noteGrainOn(0, seek, 86400) : node.bufferSource.noteGrainOn(0, seek, duration);
              } else {
                sound._loop ? node.bufferSource.start(0, seek, 86400) : node.bufferSource.start(0, seek, duration);
              }
              if (timeout !== Infinity) {
                self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
              }
              if (!internal) {
                setTimeout(function() {
                  self._emit("play", sound._id);
                  self._loadQueue();
                }, 0);
              }
            };
            if (Howler3.state === "running" && Howler3.ctx.state !== "interrupted") {
              playWebAudio();
            } else {
              self._playLock = true;
              self.once("resume", playWebAudio);
              self._clearTimer(sound._id);
            }
          } else {
            var playHtml5 = function() {
              node.currentTime = seek;
              node.muted = sound._muted || self._muted || Howler3._muted || node.muted;
              node.volume = sound._volume * Howler3.volume();
              node.playbackRate = sound._rate;
              try {
                var play = node.play();
                if (play && typeof Promise !== "undefined" && (play instanceof Promise || typeof play.then === "function")) {
                  self._playLock = true;
                  setParams();
                  play.then(function() {
                    self._playLock = false;
                    node._unlocked = true;
                    if (!internal) {
                      self._emit("play", sound._id);
                    } else {
                      self._loadQueue();
                    }
                  }).catch(function() {
                    self._playLock = false;
                    self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                    sound._ended = true;
                    sound._paused = true;
                  });
                } else if (!internal) {
                  self._playLock = false;
                  setParams();
                  self._emit("play", sound._id);
                }
                node.playbackRate = sound._rate;
                if (node.paused) {
                  self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                  return;
                }
                if (sprite !== "__default" || sound._loop) {
                  self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                } else {
                  self._endTimers[sound._id] = function() {
                    self._ended(sound);
                    node.removeEventListener("ended", self._endTimers[sound._id], false);
                  };
                  node.addEventListener("ended", self._endTimers[sound._id], false);
                }
              } catch (err) {
                self._emit("playerror", sound._id, err);
              }
            };
            if (node.src === "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA") {
              node.src = self._src;
              node.load();
            }
            var loadedNoReadyState = window && window.ejecta || !node.readyState && Howler3._navigator.isCocoonJS;
            if (node.readyState >= 3 || loadedNoReadyState) {
              playHtml5();
            } else {
              self._playLock = true;
              self._state = "loading";
              var listener = function() {
                self._state = "loaded";
                playHtml5();
                node.removeEventListener(Howler3._canPlayEvent, listener, false);
              };
              node.addEventListener(Howler3._canPlayEvent, listener, false);
              self._clearTimer(sound._id);
            }
          }
          return sound._id;
        },
        /**
         * Pause playback and save current position.
         * @param  {Number} id The sound ID (empty to pause all in group).
         * @return {Howl}
         */
        pause: function(id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "pause",
              action: function() {
                self.pause(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound && !sound._paused) {
              sound._seek = self.seek(ids[i]);
              sound._rateSeek = 0;
              sound._paused = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (!sound._node.bufferSource) {
                    continue;
                  }
                  if (typeof sound._node.bufferSource.stop === "undefined") {
                    sound._node.bufferSource.noteOff(0);
                  } else {
                    sound._node.bufferSource.stop(0);
                  }
                  self._cleanBuffer(sound._node);
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.pause();
                }
              }
            }
            if (!arguments[1]) {
              self._emit("pause", sound ? sound._id : null);
            }
          }
          return self;
        },
        /**
         * Stop playback and reset to start.
         * @param  {Number} id The sound ID (empty to stop all in group).
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Howl}
         */
        stop: function(id, internal) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "stop",
              action: function() {
                self.stop(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              sound._paused = true;
              sound._ended = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (sound._node.bufferSource) {
                    if (typeof sound._node.bufferSource.stop === "undefined") {
                      sound._node.bufferSource.noteOff(0);
                    } else {
                      sound._node.bufferSource.stop(0);
                    }
                    self._cleanBuffer(sound._node);
                  }
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.currentTime = sound._start || 0;
                  sound._node.pause();
                  if (sound._node.duration === Infinity) {
                    self._clearSound(sound._node);
                  }
                }
              }
              if (!internal) {
                self._emit("stop", sound._id);
              }
            }
          }
          return self;
        },
        /**
         * Mute/unmute a single sound or all sounds in this Howl group.
         * @param  {Boolean} muted Set to true to mute and false to unmute.
         * @param  {Number} id    The sound ID to update (omit to mute/unmute all).
         * @return {Howl}
         */
        mute: function(muted, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "mute",
              action: function() {
                self.mute(muted, id);
              }
            });
            return self;
          }
          if (typeof id === "undefined") {
            if (typeof muted === "boolean") {
              self._muted = muted;
            } else {
              return self._muted;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._muted = muted;
              if (sound._interval) {
                self._stopFade(sound._id);
              }
              if (self._webAudio && sound._node) {
                sound._node.gain.setValueAtTime(muted ? 0 : sound._volume, Howler3.ctx.currentTime);
              } else if (sound._node) {
                sound._node.muted = Howler3._muted ? true : muted;
              }
              self._emit("mute", sound._id);
            }
          }
          return self;
        },
        /**
         * Get/set the volume of this sound or of the Howl group. This method can optionally take 0, 1 or 2 arguments.
         *   volume() -> Returns the group's volume value.
         *   volume(id) -> Returns the sound id's current volume.
         *   volume(vol) -> Sets the volume of all sounds in this Howl group.
         *   volume(vol, id) -> Sets the volume of passed sound id.
         * @return {Howl/Number} Returns self or current volume.
         */
        volume: function() {
          var self = this;
          var args = arguments;
          var vol, id;
          if (args.length === 0) {
            return self._volume;
          } else if (args.length === 1 || args.length === 2 && typeof args[1] === "undefined") {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              vol = parseFloat(args[0]);
            }
          } else if (args.length >= 2) {
            vol = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "volume",
                action: function() {
                  self.volume.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._volume = vol;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                sound._volume = vol;
                if (!args[2]) {
                  self._stopFade(id[i]);
                }
                if (self._webAudio && sound._node && !sound._muted) {
                  sound._node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                } else if (sound._node && !sound._muted) {
                  sound._node.volume = vol * Howler3.volume();
                }
                self._emit("volume", sound._id);
              }
            }
          } else {
            sound = id ? self._soundById(id) : self._sounds[0];
            return sound ? sound._volume : 0;
          }
          return self;
        },
        /**
         * Fade a currently playing sound between two volumes (if no id is passed, all sounds will fade).
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id (omit to fade all sounds).
         * @return {Howl}
         */
        fade: function(from, to, len, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "fade",
              action: function() {
                self.fade(from, to, len, id);
              }
            });
            return self;
          }
          from = Math.min(Math.max(0, parseFloat(from)), 1);
          to = Math.min(Math.max(0, parseFloat(to)), 1);
          len = parseFloat(len);
          self.volume(from, id);
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (!id) {
                self._stopFade(ids[i]);
              }
              if (self._webAudio && !sound._muted) {
                var currentTime = Howler3.ctx.currentTime;
                var end = currentTime + len / 1e3;
                sound._volume = from;
                sound._node.gain.setValueAtTime(from, currentTime);
                sound._node.gain.linearRampToValueAtTime(to, end);
              }
              self._startFadeInterval(sound, from, to, len, ids[i], typeof id === "undefined");
            }
          }
          return self;
        },
        /**
         * Starts the internal interval to fade a sound.
         * @param  {Object} sound Reference to sound to fade.
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id to fade.
         * @param  {Boolean} isGroup   If true, set the volume on the group.
         */
        _startFadeInterval: function(sound, from, to, len, id, isGroup) {
          var self = this;
          var vol = from;
          var diff = to - from;
          var steps = Math.abs(diff / 0.01);
          var stepLen = Math.max(4, steps > 0 ? len / steps : len);
          var lastTick = Date.now();
          sound._fadeTo = to;
          sound._interval = setInterval(function() {
            var tick = (Date.now() - lastTick) / len;
            lastTick = Date.now();
            vol += diff * tick;
            vol = Math.round(vol * 100) / 100;
            if (diff < 0) {
              vol = Math.max(to, vol);
            } else {
              vol = Math.min(to, vol);
            }
            if (self._webAudio) {
              sound._volume = vol;
            } else {
              self.volume(vol, sound._id, true);
            }
            if (isGroup) {
              self._volume = vol;
            }
            if (to < from && vol <= to || to > from && vol >= to) {
              clearInterval(sound._interval);
              sound._interval = null;
              sound._fadeTo = null;
              self.volume(to, sound._id);
              self._emit("fade", sound._id);
            }
          }, stepLen);
        },
        /**
         * Internal method that stops the currently playing fade when
         * a new fade starts, volume is changed or the sound is stopped.
         * @param  {Number} id The sound id.
         * @return {Howl}
         */
        _stopFade: function(id) {
          var self = this;
          var sound = self._soundById(id);
          if (sound && sound._interval) {
            if (self._webAudio) {
              sound._node.gain.cancelScheduledValues(Howler3.ctx.currentTime);
            }
            clearInterval(sound._interval);
            sound._interval = null;
            self.volume(sound._fadeTo, id);
            sound._fadeTo = null;
            self._emit("fade", id);
          }
          return self;
        },
        /**
         * Get/set the loop parameter on a sound. This method can optionally take 0, 1 or 2 arguments.
         *   loop() -> Returns the group's loop value.
         *   loop(id) -> Returns the sound id's loop value.
         *   loop(loop) -> Sets the loop value for all sounds in this Howl group.
         *   loop(loop, id) -> Sets the loop value of passed sound id.
         * @return {Howl/Boolean} Returns self or current loop value.
         */
        loop: function() {
          var self = this;
          var args = arguments;
          var loop, id, sound;
          if (args.length === 0) {
            return self._loop;
          } else if (args.length === 1) {
            if (typeof args[0] === "boolean") {
              loop = args[0];
              self._loop = loop;
            } else {
              sound = self._soundById(parseInt(args[0], 10));
              return sound ? sound._loop : false;
            }
          } else if (args.length === 2) {
            loop = args[0];
            id = parseInt(args[1], 10);
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            sound = self._soundById(ids[i]);
            if (sound) {
              sound._loop = loop;
              if (self._webAudio && sound._node && sound._node.bufferSource) {
                sound._node.bufferSource.loop = loop;
                if (loop) {
                  sound._node.bufferSource.loopStart = sound._start || 0;
                  sound._node.bufferSource.loopEnd = sound._stop;
                  if (self.playing(ids[i])) {
                    self.pause(ids[i], true);
                    self.play(ids[i], true);
                  }
                }
              }
            }
          }
          return self;
        },
        /**
         * Get/set the playback rate of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   rate() -> Returns the first sound node's current playback rate.
         *   rate(id) -> Returns the sound id's current playback rate.
         *   rate(rate) -> Sets the playback rate of all sounds in this Howl group.
         *   rate(rate, id) -> Sets the playback rate of passed sound id.
         * @return {Howl/Number} Returns self or the current playback rate.
         */
        rate: function() {
          var self = this;
          var args = arguments;
          var rate, id;
          if (args.length === 0) {
            id = self._sounds[0]._id;
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              rate = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            rate = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof rate === "number") {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "rate",
                action: function() {
                  self.rate.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._rate = rate;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                if (self.playing(id[i])) {
                  sound._rateSeek = self.seek(id[i]);
                  sound._playStart = self._webAudio ? Howler3.ctx.currentTime : sound._playStart;
                }
                sound._rate = rate;
                if (self._webAudio && sound._node && sound._node.bufferSource) {
                  sound._node.bufferSource.playbackRate.setValueAtTime(rate, Howler3.ctx.currentTime);
                } else if (sound._node) {
                  sound._node.playbackRate = rate;
                }
                var seek = self.seek(id[i]);
                var duration = (self._sprite[sound._sprite][0] + self._sprite[sound._sprite][1]) / 1e3 - seek;
                var timeout = duration * 1e3 / Math.abs(sound._rate);
                if (self._endTimers[id[i]] || !sound._paused) {
                  self._clearTimer(id[i]);
                  self._endTimers[id[i]] = setTimeout(self._ended.bind(self, sound), timeout);
                }
                self._emit("rate", sound._id);
              }
            }
          } else {
            sound = self._soundById(id);
            return sound ? sound._rate : self._rate;
          }
          return self;
        },
        /**
         * Get/set the seek position of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   seek() -> Returns the first sound node's current seek position.
         *   seek(id) -> Returns the sound id's current seek position.
         *   seek(seek) -> Sets the seek position of the first sound node.
         *   seek(seek, id) -> Sets the seek position of passed sound id.
         * @return {Howl/Number} Returns self or the current seek position.
         */
        seek: function() {
          var self = this;
          var args = arguments;
          var seek, id;
          if (args.length === 0) {
            if (self._sounds.length) {
              id = self._sounds[0]._id;
            }
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else if (self._sounds.length) {
              id = self._sounds[0]._id;
              seek = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            seek = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          if (typeof id === "undefined") {
            return 0;
          }
          if (typeof seek === "number" && (self._state !== "loaded" || self._playLock)) {
            self._queue.push({
              event: "seek",
              action: function() {
                self.seek.apply(self, args);
              }
            });
            return self;
          }
          var sound = self._soundById(id);
          if (sound) {
            if (typeof seek === "number" && seek >= 0) {
              var playing = self.playing(id);
              if (playing) {
                self.pause(id, true);
              }
              sound._seek = seek;
              sound._ended = false;
              self._clearTimer(id);
              if (!self._webAudio && sound._node && !isNaN(sound._node.duration)) {
                sound._node.currentTime = seek;
              }
              var seekAndEmit = function() {
                if (playing) {
                  self.play(id, true);
                }
                self._emit("seek", id);
              };
              if (playing && !self._webAudio) {
                var emitSeek = function() {
                  if (!self._playLock) {
                    seekAndEmit();
                  } else {
                    setTimeout(emitSeek, 0);
                  }
                };
                setTimeout(emitSeek, 0);
              } else {
                seekAndEmit();
              }
            } else {
              if (self._webAudio) {
                var realTime = self.playing(id) ? Howler3.ctx.currentTime - sound._playStart : 0;
                var rateSeek = sound._rateSeek ? sound._rateSeek - sound._seek : 0;
                return sound._seek + (rateSeek + realTime * Math.abs(sound._rate));
              } else {
                return sound._node.currentTime;
              }
            }
          }
          return self;
        },
        /**
         * Check if a specific sound is currently playing or not (if id is provided), or check if at least one of the sounds in the group is playing or not.
         * @param  {Number}  id The sound id to check. If none is passed, the whole sound group is checked.
         * @return {Boolean} True if playing and false if not.
         */
        playing: function(id) {
          var self = this;
          if (typeof id === "number") {
            var sound = self._soundById(id);
            return sound ? !sound._paused : false;
          }
          for (var i = 0; i < self._sounds.length; i++) {
            if (!self._sounds[i]._paused) {
              return true;
            }
          }
          return false;
        },
        /**
         * Get the duration of this sound. Passing a sound id will return the sprite duration.
         * @param  {Number} id The sound id to check. If none is passed, return full source duration.
         * @return {Number} Audio duration in seconds.
         */
        duration: function(id) {
          var self = this;
          var duration = self._duration;
          var sound = self._soundById(id);
          if (sound) {
            duration = self._sprite[sound._sprite][1] / 1e3;
          }
          return duration;
        },
        /**
         * Returns the current loaded state of this Howl.
         * @return {String} 'unloaded', 'loading', 'loaded'
         */
        state: function() {
          return this._state;
        },
        /**
         * Unload and destroy the current Howl object.
         * This will immediately stop all sound instances attached to this group.
         */
        unload: function() {
          var self = this;
          var sounds = self._sounds;
          for (var i = 0; i < sounds.length; i++) {
            if (!sounds[i]._paused) {
              self.stop(sounds[i]._id);
            }
            if (!self._webAudio) {
              self._clearSound(sounds[i]._node);
              sounds[i]._node.removeEventListener("error", sounds[i]._errorFn, false);
              sounds[i]._node.removeEventListener(Howler3._canPlayEvent, sounds[i]._loadFn, false);
              sounds[i]._node.removeEventListener("ended", sounds[i]._endFn, false);
              Howler3._releaseHtml5Audio(sounds[i]._node);
            }
            delete sounds[i]._node;
            self._clearTimer(sounds[i]._id);
          }
          var index = Howler3._howls.indexOf(self);
          if (index >= 0) {
            Howler3._howls.splice(index, 1);
          }
          var remCache = true;
          for (i = 0; i < Howler3._howls.length; i++) {
            if (Howler3._howls[i]._src === self._src || self._src.indexOf(Howler3._howls[i]._src) >= 0) {
              remCache = false;
              break;
            }
          }
          if (cache && remCache) {
            delete cache[self._src];
          }
          Howler3.noAudio = false;
          self._state = "unloaded";
          self._sounds = [];
          self = null;
          return null;
        },
        /**
         * Listen to a custom event.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @param  {Number}   once  (INTERNAL) Marks event to fire only once.
         * @return {Howl}
         */
        on: function(event, fn, id, once) {
          var self = this;
          var events = self["_on" + event];
          if (typeof fn === "function") {
            events.push(once ? { id, fn, once } : { id, fn });
          }
          return self;
        },
        /**
         * Remove a custom event. Call without parameters to remove all events.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to remove. Leave empty to remove all.
         * @param  {Number}   id    (optional) Only remove events for this sound.
         * @return {Howl}
         */
        off: function(event, fn, id) {
          var self = this;
          var events = self["_on" + event];
          var i = 0;
          if (typeof fn === "number") {
            id = fn;
            fn = null;
          }
          if (fn || id) {
            for (i = 0; i < events.length; i++) {
              var isId = id === events[i].id;
              if (fn === events[i].fn && isId || !fn && isId) {
                events.splice(i, 1);
                break;
              }
            }
          } else if (event) {
            self["_on" + event] = [];
          } else {
            var keys = Object.keys(self);
            for (i = 0; i < keys.length; i++) {
              if (keys[i].indexOf("_on") === 0 && Array.isArray(self[keys[i]])) {
                self[keys[i]] = [];
              }
            }
          }
          return self;
        },
        /**
         * Listen to a custom event and remove it once fired.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @return {Howl}
         */
        once: function(event, fn, id) {
          var self = this;
          self.on(event, fn, id, 1);
          return self;
        },
        /**
         * Emit all events of a specific type and pass the sound id.
         * @param  {String} event Event name.
         * @param  {Number} id    Sound ID.
         * @param  {Number} msg   Message to go with event.
         * @return {Howl}
         */
        _emit: function(event, id, msg) {
          var self = this;
          var events = self["_on" + event];
          for (var i = events.length - 1; i >= 0; i--) {
            if (!events[i].id || events[i].id === id || event === "load") {
              setTimeout(function(fn) {
                fn.call(this, id, msg);
              }.bind(self, events[i].fn), 0);
              if (events[i].once) {
                self.off(event, events[i].fn, events[i].id);
              }
            }
          }
          self._loadQueue(event);
          return self;
        },
        /**
         * Queue of actions initiated before the sound has loaded.
         * These will be called in sequence, with the next only firing
         * after the previous has finished executing (even if async like play).
         * @return {Howl}
         */
        _loadQueue: function(event) {
          var self = this;
          if (self._queue.length > 0) {
            var task = self._queue[0];
            if (task.event === event) {
              self._queue.shift();
              self._loadQueue();
            }
            if (!event) {
              task.action();
            }
          }
          return self;
        },
        /**
         * Fired when playback ends at the end of the duration.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _ended: function(sound) {
          var self = this;
          var sprite = sound._sprite;
          if (!self._webAudio && sound._node && !sound._node.paused && !sound._node.ended && sound._node.currentTime < sound._stop) {
            setTimeout(self._ended.bind(self, sound), 100);
            return self;
          }
          var loop = !!(sound._loop || self._sprite[sprite][2]);
          self._emit("end", sound._id);
          if (!self._webAudio && loop) {
            self.stop(sound._id, true).play(sound._id);
          }
          if (self._webAudio && loop) {
            self._emit("play", sound._id);
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            sound._playStart = Howler3.ctx.currentTime;
            var timeout = (sound._stop - sound._start) * 1e3 / Math.abs(sound._rate);
            self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
          }
          if (self._webAudio && !loop) {
            sound._paused = true;
            sound._ended = true;
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            self._clearTimer(sound._id);
            self._cleanBuffer(sound._node);
            Howler3._autoSuspend();
          }
          if (!self._webAudio && !loop) {
            self.stop(sound._id, true);
          }
          return self;
        },
        /**
         * Clear the end timer for a sound playback.
         * @param  {Number} id The sound ID.
         * @return {Howl}
         */
        _clearTimer: function(id) {
          var self = this;
          if (self._endTimers[id]) {
            if (typeof self._endTimers[id] !== "function") {
              clearTimeout(self._endTimers[id]);
            } else {
              var sound = self._soundById(id);
              if (sound && sound._node) {
                sound._node.removeEventListener("ended", self._endTimers[id], false);
              }
            }
            delete self._endTimers[id];
          }
          return self;
        },
        /**
         * Return the sound identified by this ID, or return null.
         * @param  {Number} id Sound ID
         * @return {Object}    Sound object or null.
         */
        _soundById: function(id) {
          var self = this;
          for (var i = 0; i < self._sounds.length; i++) {
            if (id === self._sounds[i]._id) {
              return self._sounds[i];
            }
          }
          return null;
        },
        /**
         * Return an inactive sound from the pool or create a new one.
         * @return {Sound} Sound playback object.
         */
        _inactiveSound: function() {
          var self = this;
          self._drain();
          for (var i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              return self._sounds[i].reset();
            }
          }
          return new Sound2(self);
        },
        /**
         * Drain excess inactive sounds from the pool.
         */
        _drain: function() {
          var self = this;
          var limit = self._pool;
          var cnt = 0;
          var i = 0;
          if (self._sounds.length < limit) {
            return;
          }
          for (i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              cnt++;
            }
          }
          for (i = self._sounds.length - 1; i >= 0; i--) {
            if (cnt <= limit) {
              return;
            }
            if (self._sounds[i]._ended) {
              if (self._webAudio && self._sounds[i]._node) {
                self._sounds[i]._node.disconnect(0);
              }
              self._sounds.splice(i, 1);
              cnt--;
            }
          }
        },
        /**
         * Get all ID's from the sounds pool.
         * @param  {Number} id Only return one ID if one is passed.
         * @return {Array}    Array of IDs.
         */
        _getSoundIds: function(id) {
          var self = this;
          if (typeof id === "undefined") {
            var ids = [];
            for (var i = 0; i < self._sounds.length; i++) {
              ids.push(self._sounds[i]._id);
            }
            return ids;
          } else {
            return [id];
          }
        },
        /**
         * Load the sound back into the buffer source.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _refreshBuffer: function(sound) {
          var self = this;
          sound._node.bufferSource = Howler3.ctx.createBufferSource();
          sound._node.bufferSource.buffer = cache[self._src];
          if (sound._panner) {
            sound._node.bufferSource.connect(sound._panner);
          } else {
            sound._node.bufferSource.connect(sound._node);
          }
          sound._node.bufferSource.loop = sound._loop;
          if (sound._loop) {
            sound._node.bufferSource.loopStart = sound._start || 0;
            sound._node.bufferSource.loopEnd = sound._stop || 0;
          }
          sound._node.bufferSource.playbackRate.setValueAtTime(sound._rate, Howler3.ctx.currentTime);
          return self;
        },
        /**
         * Prevent memory leaks by cleaning up the buffer source after playback.
         * @param  {Object} node Sound's audio node containing the buffer source.
         * @return {Howl}
         */
        _cleanBuffer: function(node) {
          var self = this;
          var isIOS = Howler3._navigator && Howler3._navigator.vendor.indexOf("Apple") >= 0;
          if (!node.bufferSource) {
            return self;
          }
          if (Howler3._scratchBuffer && node.bufferSource) {
            node.bufferSource.onended = null;
            node.bufferSource.disconnect(0);
            if (isIOS) {
              try {
                node.bufferSource.buffer = Howler3._scratchBuffer;
              } catch (e) {
              }
            }
          }
          node.bufferSource = null;
          return self;
        },
        /**
         * Set the source to a 0-second silence to stop any downloading (except in IE).
         * @param  {Object} node Audio node to clear.
         */
        _clearSound: function(node) {
          var checkIE = /MSIE |Trident\//.test(Howler3._navigator && Howler3._navigator.userAgent);
          if (!checkIE) {
            node.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
          }
        }
      };
      var Sound2 = function(howl) {
        this._parent = howl;
        this.init();
      };
      Sound2.prototype = {
        /**
         * Initialize a new Sound object.
         * @return {Sound}
         */
        init: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          parent._sounds.push(self);
          self.create();
          return self;
        },
        /**
         * Create and setup a new sound object, whether HTML5 Audio or Web Audio.
         * @return {Sound}
         */
        create: function() {
          var self = this;
          var parent = self._parent;
          var volume = Howler3._muted || self._muted || self._parent._muted ? 0 : self._volume;
          if (parent._webAudio) {
            self._node = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
            self._node.gain.setValueAtTime(volume, Howler3.ctx.currentTime);
            self._node.paused = true;
            self._node.connect(Howler3.masterGain);
          } else if (!Howler3.noAudio) {
            self._node = Howler3._obtainHtml5Audio();
            self._errorFn = self._errorListener.bind(self);
            self._node.addEventListener("error", self._errorFn, false);
            self._loadFn = self._loadListener.bind(self);
            self._node.addEventListener(Howler3._canPlayEvent, self._loadFn, false);
            self._endFn = self._endListener.bind(self);
            self._node.addEventListener("ended", self._endFn, false);
            self._node.src = parent._src;
            self._node.preload = parent._preload === true ? "auto" : parent._preload;
            self._node.volume = volume * Howler3.volume();
            self._node.load();
          }
          return self;
        },
        /**
         * Reset the parameters of this sound to the original state (for recycle).
         * @return {Sound}
         */
        reset: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._rateSeek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          return self;
        },
        /**
         * HTML5 Audio error listener callback.
         */
        _errorListener: function() {
          var self = this;
          self._parent._emit("loaderror", self._id, self._node.error ? self._node.error.code : 0);
          self._node.removeEventListener("error", self._errorFn, false);
        },
        /**
         * HTML5 Audio canplaythrough listener callback.
         */
        _loadListener: function() {
          var self = this;
          var parent = self._parent;
          parent._duration = Math.ceil(self._node.duration * 10) / 10;
          if (Object.keys(parent._sprite).length === 0) {
            parent._sprite = { __default: [0, parent._duration * 1e3] };
          }
          if (parent._state !== "loaded") {
            parent._state = "loaded";
            parent._emit("load");
            parent._loadQueue();
          }
          self._node.removeEventListener(Howler3._canPlayEvent, self._loadFn, false);
        },
        /**
         * HTML5 Audio ended listener callback.
         */
        _endListener: function() {
          var self = this;
          var parent = self._parent;
          if (parent._duration === Infinity) {
            parent._duration = Math.ceil(self._node.duration * 10) / 10;
            if (parent._sprite.__default[1] === Infinity) {
              parent._sprite.__default[1] = parent._duration * 1e3;
            }
            parent._ended(self);
          }
          self._node.removeEventListener("ended", self._endFn, false);
        }
      };
      var cache = {};
      var loadBuffer = function(self) {
        var url = self._src;
        if (cache[url]) {
          self._duration = cache[url].duration;
          loadSound(self);
          return;
        }
        if (/^data:[^;]+;base64,/.test(url)) {
          var data = atob(url.split(",")[1]);
          var dataView = new Uint8Array(data.length);
          for (var i = 0; i < data.length; ++i) {
            dataView[i] = data.charCodeAt(i);
          }
          decodeAudioData(dataView.buffer, self);
        } else {
          var xhr = new XMLHttpRequest();
          xhr.open(self._xhr.method, url, true);
          xhr.withCredentials = self._xhr.withCredentials;
          xhr.responseType = "arraybuffer";
          if (self._xhr.headers) {
            Object.keys(self._xhr.headers).forEach(function(key2) {
              xhr.setRequestHeader(key2, self._xhr.headers[key2]);
            });
          }
          xhr.onload = function() {
            var code = (xhr.status + "")[0];
            if (code !== "0" && code !== "2" && code !== "3") {
              self._emit("loaderror", null, "Failed loading audio file with status: " + xhr.status + ".");
              return;
            }
            decodeAudioData(xhr.response, self);
          };
          xhr.onerror = function() {
            if (self._webAudio) {
              self._html5 = true;
              self._webAudio = false;
              self._sounds = [];
              delete cache[url];
              self.load();
            }
          };
          safeXhrSend(xhr);
        }
      };
      var safeXhrSend = function(xhr) {
        try {
          xhr.send();
        } catch (e) {
          xhr.onerror();
        }
      };
      var decodeAudioData = function(arraybuffer, self) {
        var error = function() {
          self._emit("loaderror", null, "Decoding audio data failed.");
        };
        var success = function(buffer) {
          if (buffer && self._sounds.length > 0) {
            cache[self._src] = buffer;
            loadSound(self, buffer);
          } else {
            error();
          }
        };
        if (typeof Promise !== "undefined" && Howler3.ctx.decodeAudioData.length === 1) {
          Howler3.ctx.decodeAudioData(arraybuffer).then(success).catch(error);
        } else {
          Howler3.ctx.decodeAudioData(arraybuffer, success, error);
        }
      };
      var loadSound = function(self, buffer) {
        if (buffer && !self._duration) {
          self._duration = buffer.duration;
        }
        if (Object.keys(self._sprite).length === 0) {
          self._sprite = { __default: [0, self._duration * 1e3] };
        }
        if (self._state !== "loaded") {
          self._state = "loaded";
          self._emit("load");
          self._loadQueue();
        }
      };
      var setupAudioContext = function() {
        if (!Howler3.usingWebAudio) {
          return;
        }
        try {
          if (typeof AudioContext !== "undefined") {
            Howler3.ctx = new AudioContext();
          } else if (typeof webkitAudioContext !== "undefined") {
            Howler3.ctx = new webkitAudioContext();
          } else {
            Howler3.usingWebAudio = false;
          }
        } catch (e) {
          Howler3.usingWebAudio = false;
        }
        if (!Howler3.ctx) {
          Howler3.usingWebAudio = false;
        }
        var iOS = /iP(hone|od|ad)/.test(Howler3._navigator && Howler3._navigator.platform);
        var appVersion = Howler3._navigator && Howler3._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/);
        var version = appVersion ? parseInt(appVersion[1], 10) : null;
        if (iOS && version && version < 9) {
          var safari = /safari/.test(Howler3._navigator && Howler3._navigator.userAgent.toLowerCase());
          if (Howler3._navigator && !safari) {
            Howler3.usingWebAudio = false;
          }
        }
        if (Howler3.usingWebAudio) {
          Howler3.masterGain = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
          Howler3.masterGain.gain.setValueAtTime(Howler3._muted ? 0 : Howler3._volume, Howler3.ctx.currentTime);
          Howler3.masterGain.connect(Howler3.ctx.destination);
        }
        Howler3._setup();
      };
      if (typeof define === "function" && define.amd) {
        define([], function() {
          return {
            Howler: Howler3,
            Howl: Howl3
          };
        });
      }
      if (typeof exports !== "undefined") {
        exports.Howler = Howler3;
        exports.Howl = Howl3;
      }
      if (typeof global !== "undefined") {
        global.HowlerGlobal = HowlerGlobal2;
        global.Howler = Howler3;
        global.Howl = Howl3;
        global.Sound = Sound2;
      } else if (typeof window !== "undefined") {
        window.HowlerGlobal = HowlerGlobal2;
        window.Howler = Howler3;
        window.Howl = Howl3;
        window.Sound = Sound2;
      }
    })();
    (function() {
      "use strict";
      HowlerGlobal.prototype._pos = [0, 0, 0];
      HowlerGlobal.prototype._orientation = [0, 0, -1, 0, 1, 0];
      HowlerGlobal.prototype.stereo = function(pan) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        for (var i = self._howls.length - 1; i >= 0; i--) {
          self._howls[i].stereo(pan);
        }
        return self;
      };
      HowlerGlobal.prototype.pos = function(x, y, z) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        y = typeof y !== "number" ? self._pos[1] : y;
        z = typeof z !== "number" ? self._pos[2] : z;
        if (typeof x === "number") {
          self._pos = [x, y, z];
          if (typeof self.ctx.listener.positionX !== "undefined") {
            self.ctx.listener.positionX.setTargetAtTime(self._pos[0], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionY.setTargetAtTime(self._pos[1], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionZ.setTargetAtTime(self._pos[2], Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setPosition(self._pos[0], self._pos[1], self._pos[2]);
          }
        } else {
          return self._pos;
        }
        return self;
      };
      HowlerGlobal.prototype.orientation = function(x, y, z, xUp, yUp, zUp) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        var or = self._orientation;
        y = typeof y !== "number" ? or[1] : y;
        z = typeof z !== "number" ? or[2] : z;
        xUp = typeof xUp !== "number" ? or[3] : xUp;
        yUp = typeof yUp !== "number" ? or[4] : yUp;
        zUp = typeof zUp !== "number" ? or[5] : zUp;
        if (typeof x === "number") {
          self._orientation = [x, y, z, xUp, yUp, zUp];
          if (typeof self.ctx.listener.forwardX !== "undefined") {
            self.ctx.listener.forwardX.setTargetAtTime(x, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardY.setTargetAtTime(y, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardZ.setTargetAtTime(z, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upX.setTargetAtTime(xUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upY.setTargetAtTime(yUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upZ.setTargetAtTime(zUp, Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setOrientation(x, y, z, xUp, yUp, zUp);
          }
        } else {
          return or;
        }
        return self;
      };
      Howl.prototype.init = /* @__PURE__ */ (function(_super) {
        return function(o) {
          var self = this;
          self._orientation = o.orientation || [1, 0, 0];
          self._stereo = o.stereo || null;
          self._pos = o.pos || null;
          self._pannerAttr = {
            coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : 360,
            coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : 360,
            coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : 0,
            distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : "inverse",
            maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : 1e4,
            panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : "HRTF",
            refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : 1,
            rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : 1
          };
          self._onstereo = o.onstereo ? [{ fn: o.onstereo }] : [];
          self._onpos = o.onpos ? [{ fn: o.onpos }] : [];
          self._onorientation = o.onorientation ? [{ fn: o.onorientation }] : [];
          return _super.call(this, o);
        };
      })(Howl.prototype.init);
      Howl.prototype.stereo = function(pan, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "stereo",
            action: function() {
              self.stereo(pan, id);
            }
          });
          return self;
        }
        var pannerType = typeof Howler.ctx.createStereoPanner === "undefined" ? "spatial" : "stereo";
        if (typeof id === "undefined") {
          if (typeof pan === "number") {
            self._stereo = pan;
            self._pos = [pan, 0, 0];
          } else {
            return self._stereo;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof pan === "number") {
              sound._stereo = pan;
              sound._pos = [pan, 0, 0];
              if (sound._node) {
                sound._pannerAttr.panningModel = "equalpower";
                if (!sound._panner || !sound._panner.pan) {
                  setupPanner(sound, pannerType);
                }
                if (pannerType === "spatial") {
                  if (typeof sound._panner.positionX !== "undefined") {
                    sound._panner.positionX.setValueAtTime(pan, Howler.ctx.currentTime);
                    sound._panner.positionY.setValueAtTime(0, Howler.ctx.currentTime);
                    sound._panner.positionZ.setValueAtTime(0, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setPosition(pan, 0, 0);
                  }
                } else {
                  sound._panner.pan.setValueAtTime(pan, Howler.ctx.currentTime);
                }
              }
              self._emit("stereo", sound._id);
            } else {
              return sound._stereo;
            }
          }
        }
        return self;
      };
      Howl.prototype.pos = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "pos",
            action: function() {
              self.pos(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? 0 : y;
        z = typeof z !== "number" ? -0.5 : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._pos = [x, y, z];
          } else {
            return self._pos;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._pos = [x, y, z];
              if (sound._node) {
                if (!sound._panner || sound._panner.pan) {
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.positionX !== "undefined") {
                  sound._panner.positionX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.positionY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.positionZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setPosition(x, y, z);
                }
              }
              self._emit("pos", sound._id);
            } else {
              return sound._pos;
            }
          }
        }
        return self;
      };
      Howl.prototype.orientation = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "orientation",
            action: function() {
              self.orientation(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? self._orientation[1] : y;
        z = typeof z !== "number" ? self._orientation[2] : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._orientation = [x, y, z];
          } else {
            return self._orientation;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._orientation = [x, y, z];
              if (sound._node) {
                if (!sound._panner) {
                  if (!sound._pos) {
                    sound._pos = self._pos || [0, 0, -0.5];
                  }
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.orientationX !== "undefined") {
                  sound._panner.orientationX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.orientationY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.orientationZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setOrientation(x, y, z);
                }
              }
              self._emit("orientation", sound._id);
            } else {
              return sound._orientation;
            }
          }
        }
        return self;
      };
      Howl.prototype.pannerAttr = function() {
        var self = this;
        var args = arguments;
        var o, id, sound;
        if (!self._webAudio) {
          return self;
        }
        if (args.length === 0) {
          return self._pannerAttr;
        } else if (args.length === 1) {
          if (typeof args[0] === "object") {
            o = args[0];
            if (typeof id === "undefined") {
              if (!o.pannerAttr) {
                o.pannerAttr = {
                  coneInnerAngle: o.coneInnerAngle,
                  coneOuterAngle: o.coneOuterAngle,
                  coneOuterGain: o.coneOuterGain,
                  distanceModel: o.distanceModel,
                  maxDistance: o.maxDistance,
                  refDistance: o.refDistance,
                  rolloffFactor: o.rolloffFactor,
                  panningModel: o.panningModel
                };
              }
              self._pannerAttr = {
                coneInnerAngle: typeof o.pannerAttr.coneInnerAngle !== "undefined" ? o.pannerAttr.coneInnerAngle : self._coneInnerAngle,
                coneOuterAngle: typeof o.pannerAttr.coneOuterAngle !== "undefined" ? o.pannerAttr.coneOuterAngle : self._coneOuterAngle,
                coneOuterGain: typeof o.pannerAttr.coneOuterGain !== "undefined" ? o.pannerAttr.coneOuterGain : self._coneOuterGain,
                distanceModel: typeof o.pannerAttr.distanceModel !== "undefined" ? o.pannerAttr.distanceModel : self._distanceModel,
                maxDistance: typeof o.pannerAttr.maxDistance !== "undefined" ? o.pannerAttr.maxDistance : self._maxDistance,
                refDistance: typeof o.pannerAttr.refDistance !== "undefined" ? o.pannerAttr.refDistance : self._refDistance,
                rolloffFactor: typeof o.pannerAttr.rolloffFactor !== "undefined" ? o.pannerAttr.rolloffFactor : self._rolloffFactor,
                panningModel: typeof o.pannerAttr.panningModel !== "undefined" ? o.pannerAttr.panningModel : self._panningModel
              };
            }
          } else {
            sound = self._soundById(parseInt(args[0], 10));
            return sound ? sound._pannerAttr : self._pannerAttr;
          }
        } else if (args.length === 2) {
          o = args[0];
          id = parseInt(args[1], 10);
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          sound = self._soundById(ids[i]);
          if (sound) {
            var pa = sound._pannerAttr;
            pa = {
              coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : pa.coneInnerAngle,
              coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : pa.coneOuterAngle,
              coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : pa.coneOuterGain,
              distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : pa.distanceModel,
              maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : pa.maxDistance,
              refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : pa.refDistance,
              rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : pa.rolloffFactor,
              panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : pa.panningModel
            };
            var panner = sound._panner;
            if (!panner) {
              if (!sound._pos) {
                sound._pos = self._pos || [0, 0, -0.5];
              }
              setupPanner(sound, "spatial");
              panner = sound._panner;
            }
            panner.coneInnerAngle = pa.coneInnerAngle;
            panner.coneOuterAngle = pa.coneOuterAngle;
            panner.coneOuterGain = pa.coneOuterGain;
            panner.distanceModel = pa.distanceModel;
            panner.maxDistance = pa.maxDistance;
            panner.refDistance = pa.refDistance;
            panner.rolloffFactor = pa.rolloffFactor;
            panner.panningModel = pa.panningModel;
          }
        }
        return self;
      };
      Sound.prototype.init = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          _super.call(this);
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          }
        };
      })(Sound.prototype.init);
      Sound.prototype.reset = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          } else if (self._panner) {
            self._panner.disconnect(0);
            self._panner = void 0;
            parent._refreshBuffer(self);
          }
          return _super.call(this);
        };
      })(Sound.prototype.reset);
      var setupPanner = function(sound, type) {
        type = type || "spatial";
        if (type === "spatial") {
          sound._panner = Howler.ctx.createPanner();
          sound._panner.coneInnerAngle = sound._pannerAttr.coneInnerAngle;
          sound._panner.coneOuterAngle = sound._pannerAttr.coneOuterAngle;
          sound._panner.coneOuterGain = sound._pannerAttr.coneOuterGain;
          sound._panner.distanceModel = sound._pannerAttr.distanceModel;
          sound._panner.maxDistance = sound._pannerAttr.maxDistance;
          sound._panner.refDistance = sound._pannerAttr.refDistance;
          sound._panner.rolloffFactor = sound._pannerAttr.rolloffFactor;
          sound._panner.panningModel = sound._pannerAttr.panningModel;
          if (typeof sound._panner.positionX !== "undefined") {
            sound._panner.positionX.setValueAtTime(sound._pos[0], Howler.ctx.currentTime);
            sound._panner.positionY.setValueAtTime(sound._pos[1], Howler.ctx.currentTime);
            sound._panner.positionZ.setValueAtTime(sound._pos[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setPosition(sound._pos[0], sound._pos[1], sound._pos[2]);
          }
          if (typeof sound._panner.orientationX !== "undefined") {
            sound._panner.orientationX.setValueAtTime(sound._orientation[0], Howler.ctx.currentTime);
            sound._panner.orientationY.setValueAtTime(sound._orientation[1], Howler.ctx.currentTime);
            sound._panner.orientationZ.setValueAtTime(sound._orientation[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setOrientation(sound._orientation[0], sound._orientation[1], sound._orientation[2]);
          }
        } else {
          sound._panner = Howler.ctx.createStereoPanner();
          sound._panner.pan.setValueAtTime(sound._stereo, Howler.ctx.currentTime);
        }
        sound._panner.connect(sound._node);
        if (!sound._paused) {
          sound._parent.pause(sound._id, true).play(sound._id, true);
        }
      };
    })();
  }
});

// src/content.en.json
var content_en_default = {
  \u7FE0\u7AF9\u53E4\u9053: "Jade Bamboo Trail",
  "\u7AF9\u6D77\u6668\u9727\u63A9\u4F4F\u86C7\u5F62\u77F3\u5F91\u3002\u7528\u8FF4\u5F4E\u7BC9\u53F0\u8B93\u7BAD\u6A13\u91CD\u8907\u6514\u622A\uFF0C\u518D\u5B88\u4F4F\u9580\u524D\u6700\u5F8C\u4E00\u500B\u8F49\u89D2\u3002": "Dawn mist hides a winding stone path. Place Arrow Towers at the bends for overlapping shots, then guard the final corner.",
  "\u8FF4\u5F4E\u55AE\u7DDA \xB7 \u7FE0\u7532\u7AF9\u9B41": "Winding lane \xB7 Jade Bamboo Sentinel",
  "\u958B\u5C40\u5148\u5B88\u897F\u9762\u5169\u500B\u8FF4\u5F4E\uFF0C\u7559\u93AE\u9B42\u7B26\u53F0\u61C9\u4ED8\u5F8C\u7E8C\u6F5B\u5730\u4F0F\u5175\u3002": "Cover the two western bends first. Save a Spirit Seal for burrowing ambushers.",
  \u7FE0\u7532\u7AF9\u9B41: "Jade Bamboo Sentinel",
  "\u7FE0\u7AF9\u53E4\u9053 \xB7 \u91CD\u660E": "Jade Bamboo Trail Secured",
  "\u7FE0\u7532\u7AF9\u9B41\u5DF2\u6557\uFF0C\u7FE0\u7AF9\u53E4\u9053\u5605\u71C8\u706B\u518D\u5EA6\u4EAE\u8D77\u3002": "The Jade Bamboo Sentinel has fallen. Lanterns glow along the bamboo trail once more.",
  "\u7FE0\u7AF9\u53E4\u9053 \xB7 \u5931\u5B88": "Jade Bamboo Trail Lost",
  "\u91CD\u6574\u7BC9\u53F0\u5E03\u5C40\uFF0C\u518D\u8FD4\u56DE\u95DC\u53E3\u3002\u958B\u5C40\u63D0\u793A\uFF1A\u958B\u5C40\u5148\u5B88\u897F\u9762\u5169\u500B\u8FF4\u5F4E\uFF0C\u7559\u93AE\u9B42\u7B26\u53F0\u61C9\u4ED8\u5F8C\u7E8C\u6F5B\u5730\u4F0F\u5175\u3002": "Try a new layout. Cover the western bends first and bring a Spirit Seal for burrowers.",
  \u8D64\u7210\u7926\u95DC: "Cinnabar Forge",
  "\u7210\u706B\u6620\u7167\u9ED1\u77F3\u68E7\u6A4B\uFF1B\u5357\u7926\u9053\u8207\u5317\u7210\u68E7\u532F\u5165\u4E00\u689D\u9435\u6A4B\u3002\u706B\u7832\u53EF\u4EE5\u540C\u6642\u6E05\u7406\u5728\u6A4B\u4E0A\u64E0\u6210\u4E00\u7DDA\u7684\u6575\u7FA4\u3002": "Two mining walkways cross glowing basalt and merge on an iron bridge. Mortars can catch both groups at the crossing.",
  "\u7194\u7210\u96D9\u68E7 \xB7 \u7194\u9444\u5DE8\u76E3": "Twin forge lanes \xB7 Molten Overseer",
  "\u5317\u7210\u5148\u92D2\u8207\u5357\u9053\u65A5\u5019\u8D70\u4E0D\u540C\u8DEF\uFF0C\u9996\u6CE2\u8981\u7559\u5169\u7DDA\u706B\u529B\u3002": "Scouts enter from the south and vanguards come from the north. Cover both lanes.",
  \u7194\u9444\u5DE8\u76E3: "Molten Overseer",
  "\u8D64\u7210\u7926\u95DC \xB7 \u91CD\u660E": "Cinnabar Forge Secured",
  "\u7194\u9444\u5DE8\u76E3\u5DF2\u6557\uFF0C\u8D64\u7210\u7926\u95DC\u5605\u71C8\u706B\u518D\u5EA6\u4EAE\u8D77\u3002": "The Molten Overseer has fallen and the forge lanterns shine again.",
  "\u8D64\u7210\u7926\u95DC \xB7 \u5931\u5B88": "Cinnabar Forge Lost",
  "\u91CD\u6574\u7BC9\u53F0\u5E03\u5C40\uFF0C\u518D\u8FD4\u56DE\u95DC\u53E3\u3002\u958B\u5C40\u63D0\u793A\uFF1A\u5317\u7210\u5148\u92D2\u8207\u5357\u9053\u65A5\u5019\u8D70\u4E0D\u540C\u8DEF\uFF0C\u9996\u6CE2\u8981\u7559\u5169\u7DDA\u706B\u529B\u3002": "Try a new layout. Cover both routes before the first wave.",
  \u61F8\u96F2\u9053\u89C0: "Cloud Temple",
  "\u5357\u5317\u5169\u689D\u61F8\u68E7\u7A7F\u904E\u96F2\u6D77\uFF0C\u4E0A\u5230\u4E2D\u592E\u9AD8\u81FA\u5F8C\u532F\u5165\u9053\u89C0\u3002\u98DB\u7FFC\u968A\u903C\u4F60\u5728\u8996\u91CE\u597D\u7684\u77F3\u5EA7\u5B89\u6392\u5C0D\u7A7A\u3002": "Two bridges climb over the clouds and meet at the temple. Place anti-air towers on platforms overlooking the crossings.",
  "\u61F8\u7A7A\u68E7\u6A4B \xB7 \u5B64\u9DB4\u5F15\u98A8\u4F7F": "Sky bridges \xB7 Crane Windcaller",
  "\u5169\u68E7\u7686\u6709\u98DB\u7FFC\uFF0C\u7B2C\u4E8C\u6CE2\u958B\u59CB\u8981\u6E96\u5099\u5FA1\u98A8\u5E61\u3002": "Gliders use both bridges. Have a Wind Banner ready for wave two.",
  \u5B64\u9DB4\u5F15\u98A8\u4F7F: "Crane Windcaller",
  "\u61F8\u96F2\u9053\u89C0 \xB7 \u91CD\u660E": "Cloud Temple Secured",
  "\u5B64\u9DB4\u5F15\u98A8\u4F7F\u5DF2\u6557\uFF0C\u61F8\u96F2\u9053\u89C0\u5605\u71C8\u706B\u518D\u5EA6\u4EAE\u8D77\u3002": "The Crane Windcaller has fallen. Light returns to the Cloud Temple.",
  "\u61F8\u96F2\u9053\u89C0 \xB7 \u5931\u5B88": "Cloud Temple Lost",
  "\u91CD\u6574\u7BC9\u53F0\u5E03\u5C40\uFF0C\u518D\u8FD4\u56DE\u95DC\u53E3\u3002\u958B\u5C40\u63D0\u793A\uFF1A\u5169\u68E7\u7686\u6709\u98DB\u7FFC\uFF0C\u7B2C\u4E8C\u6CE2\u958B\u59CB\u8981\u6E96\u5099\u5FA1\u98A8\u5E61\u3002": "Try a new layout. Prepare Wind Banners for gliders on both bridges.",
  \u9E7D\u6FA4\u6C34\u5BE8: "Saltmarsh Stockade",
  "\u8606\u8466\u6DFA\u7058\u5207\u51FA\u5357\u5317\u5169\u689D\u6728\u9053\uFF0C\u6700\u5F8C\u540C\u62B5\u5BE8\u9580\u6C34\u9598\u3002\u88DD\u597D\u96D9\u7DDA\u9632\u79A6\uFF0C\u6BD4\u5B88\u4F4F\u4E00\u500B\u5165\u53E3\u91CD\u8981\u3002": "North and south boardwalks cross the shallows and meet at the floodgate. Cover both approaches, not just one.",
  "\u6C34\u9598\u96D9\u8DEF \xB7 \u62AC\u6F6E\u8606\u738B": "Twin floodgate lanes \xB7 Reedback Tide King",
  "\u6FA4\u5FC3\u7684\u70AE\u4F4D\u80FD\u652F\u63F4\u5169\u8DEF\u3002\u6B21\u6CE2\u7684\u4F0F\u5175\u6703\u7531\u5357\u6FA4\u5148\u51FA\u3002": "A mortar in the center can cover both lanes. The next ambush starts in the south.",
  \u62AC\u6F6E\u8606\u738B: "Reedback Tide King",
  "\u9E7D\u6FA4\u6C34\u5BE8 \xB7 \u91CD\u660E": "Saltmarsh Stockade Secured",
  "\u62AC\u6F6E\u8606\u738B\u5DF2\u6557\uFF0C\u9E7D\u6FA4\u6C34\u5BE8\u5605\u71C8\u706B\u518D\u5EA6\u4EAE\u8D77\u3002": "The Reedback Tide King has fallen and the floodgate stands.",
  "\u9E7D\u6FA4\u6C34\u5BE8 \xB7 \u5931\u5B88": "Saltmarsh Stockade Lost",
  "\u91CD\u6574\u7BC9\u53F0\u5E03\u5C40\uFF0C\u518D\u8FD4\u56DE\u95DC\u53E3\u3002\u958B\u5C40\u63D0\u793A\uFF1A\u6FA4\u5FC3\u7684\u70AE\u4F4D\u80FD\u652F\u63F4\u5169\u8DEF\u3002\u6B21\u6CE2\u7684\u4F0F\u5175\u6703\u7531\u5357\u6FA4\u5148\u51FA\u3002": "Try a central mortar and prepare for the southern ambush.",
  \u5E7D\u6DF5\u53E4\u9675: "Sunken Necropolis",
  "\u51B7\u7D2B\u51A5\u71C8\u7167\u51FA\u5C64\u5C64\u4E0B\u6C89\u7684\u77F3\u5ECA\u3002\u5357\u5317\u5206\u9053\u8F49\u5165\u4E3B\u6BBF\uFF0C\u72F9\u7A84\u7684\u5408\u6D41\u53E3\u9069\u5408\u7832\u64CA\u8207\u9023\u96F7\u3002": "Violet lanterns light stone galleries that descend to one hall. The narrow junction favors mortars and chain lightning.",
  "\u96D9\u8DEF\u4E0B\u6C89\u77F3\u5ECA \xB7 \u93AE\u9675\u77F3\u885B": "Sunken galleries \xB7 Tombstone Guardian",
  "\u5169\u7FFC\u7BC9\u53F0\u90FD\u53EF\u6514\u622A\u5206\u88C2\u5B62\u9AD4\uFF1B\u7B2C\u4E8C\u6CE2\u518D\u5B89\u6392\u7167\u5730\u7684\u65E5\u8F2A\u5854\u3002": "Watch both flanks for splitting beetles. Add a Sun Mirror in wave two.",
  \u93AE\u9675\u77F3\u885B: "Tombstone Guardian",
  "\u5E7D\u6DF5\u53E4\u9675 \xB7 \u91CD\u660E": "Sunken Necropolis Secured",
  "\u93AE\u9675\u77F3\u885B\u5DF2\u6557\uFF0C\u5E7D\u6DF5\u53E4\u9675\u5605\u71C8\u706B\u518D\u5EA6\u4EAE\u8D77\u3002": "The Tombstone Guardian has fallen and the burial hall shines again.",
  "\u5E7D\u6DF5\u53E4\u9675 \xB7 \u5931\u5B88": "Sunken Necropolis Lost",
  "\u91CD\u6574\u7BC9\u53F0\u5E03\u5C40\uFF0C\u518D\u8FD4\u56DE\u95DC\u53E3\u3002\u958B\u5C40\u63D0\u793A\uFF1A\u5169\u7FFC\u7BC9\u53F0\u90FD\u53EF\u6514\u622A\u5206\u88C2\u5B62\u9AD4\uFF1B\u7B2C\u4E8C\u6CE2\u518D\u5B89\u6392\u7167\u5730\u7684\u65E5\u8F2A\u5854\u3002": "Cover both flanks for splitters and raise a Sun Mirror for armored enemies.",
  \u8D64\u71C8\u7687\u57CE: "Scarlet Lantern City",
  "\u98DB\u6A90\u3001\u7D05\u7246\u8207\u6210\u6392\u6731\u71C8\u628A\u7687\u57CE\u5206\u6210\u5317\u8857\u53CA\u5357\u574A\u3002\u6575\u8ECD\u6CBF\u5169\u689D\u8857\u9053\u4EA4\u932F\u9032\u57CE\uFF0C\u6700\u7D42\u903C\u5411\u5167\u5BAE\u3002": "Red walls and lanterns frame two streets. Enemies alternate between the northern market and southern ward on the way to the palace.",
  "\u5357\u5317\u574A\u5DF7 \xB7 \u8D64\u65CC\u7981\u8ECD\u7763\u738B": "Twin city streets \xB7 Crimson Guard Marshal",
  "\u5317\u65E9\u53E3\u5148\u9020\u7BAD\u6A13\uFF1B\u7B2C\u4E8C\u5EA7\u5B88\u5357\u574A\uFF0C\u96A8\u5F8C\u9810\u7559\u8CC7\u91D1\u6DFB\u5FA1\u98A8\u5E61\u5C0D\u7A7A\u3002": "Build an Arrow Tower on the north approach, cover the southern ward next, then save for a Wind Banner.",
  \u8D64\u65CC\u7981\u8ECD\u7763\u738B: "Crimson Guard Marshal",
  "\u8D64\u71C8\u7687\u57CE \xB7 \u91CD\u660E": "Scarlet Lantern City Secured",
  "\u8D64\u65CC\u7981\u8ECD\u7763\u738B\u5DF2\u6557\uFF0C\u8D64\u71C8\u7687\u57CE\u5605\u71C8\u706B\u518D\u5EA6\u4EAE\u8D77\u3002": "The Crimson Guard Marshal has fallen. Scarlet Lantern City is safe.",
  "\u8D64\u71C8\u7687\u57CE \xB7 \u5931\u5B88": "Scarlet Lantern City Lost",
  "\u91CD\u6574\u7BC9\u53F0\u5E03\u5C40\uFF0C\u518D\u8FD4\u56DE\u95DC\u53E3\u3002\u958B\u5C40\u63D0\u793A\uFF1A\u5317\u65E9\u53E3\u5148\u9020\u7BAD\u6A13\uFF1B\u7B2C\u4E8C\u5EA7\u5B88\u5357\u574A\uFF0C\u96A8\u5F8C\u9810\u7559\u8CC7\u91D1\u6DFB\u5FA1\u98A8\u5E61\u5C0D\u7A7A\u3002": "Cover north and south first, then save for anti-air.",
  \u96F7\u9706\u5929\u9580: "Thundergate Citadel",
  "\u96EA\u6697\u7FA4\u5D16\u6258\u8D77\u5357\u5317\u5169\u689D\u6298\u8C37\u68E7\u9053\u3002\u96F7\u524D\u96F2\u53F0\u662F\u806F\u9632\u95DC\u9375\uFF0C\u672B\u6BB5\u5761\u8DEF\u5247\u662F\u93AE\u738B\u9732\u6838\u6642\u7684\u6700\u5F8C\u5C04\u754C\u3002": "Two cliff walks wind through dark snow. Cover the central ridge, then focus the king from the final climb when its core opens.",
  "\u5C94\u8C37\u7D42\u6230 \xB7 \u96F7\u7344\u93AE\u738B": "Cliffside finale \xB7 Thunder Gaoler",
  "\u5148\u8B93\u5169\u8DEF\u5404\u6709\u8F38\u51FA\uFF0C\u518D\u5C07\u7832\u706B\u3001\u63A7\u5236\u53CA\u7834\u7532\u96C6\u4E2D\u5728\u96F7\u53F0\u3002": "Start with damage on both roads. Stack splash damage, crowd control and armor break near the Thunder Platform.",
  \u96F7\u7344\u93AE\u738B: "Thunder Gaoler",
  "\u96F7\u9706\u5929\u9580 \xB7 \u91CD\u660E": "Thundergate Citadel Secured",
  "\u96F7\u7344\u93AE\u738B\u5DF2\u6557\uFF0C\u96F7\u9706\u5929\u9580\u5605\u71C8\u706B\u518D\u5EA6\u4EAE\u8D77\u3002": "The Thunder Gaoler has fallen and Thundergate Citadel holds.",
  "\u96F7\u9706\u5929\u9580 \xB7 \u5931\u5B88": "Thundergate Citadel Lost",
  "\u91CD\u6574\u7BC9\u53F0\u5E03\u5C40\uFF0C\u518D\u8FD4\u56DE\u95DC\u53E3\u3002\u958B\u5C40\u63D0\u793A\uFF1A\u5148\u8B93\u5169\u8DEF\u5404\u6709\u8F38\u51FA\uFF0C\u518D\u5C07\u7832\u706B\u3001\u63A7\u5236\u53CA\u7834\u7532\u96C6\u4E2D\u5728\u96F7\u53F0\u3002": "Cover both roads, then combine splash damage, control and armor break at the Thunder Platform.",
  \u96EA\u5C71\u71C8\u57CE: "Snow Bastion",
  "\u7D93\u5178\u516B\u6CE2\u55AE\u8DEF\u5B88\u57CE\uFF0C\u4E5D\u5EA7\u96EA\u5DBA\u7BC9\u53F0\u7E31\u6DF1\u5354\u9632\uFF0C\u7D42\u5C40\u8FCE\u6230\u971C\u5CA9\u5DE8\u50CF\u9996\u9818\u3002": "Defend one lane across eight waves. Nine platforms lead to a showdown with the Froststone Colossus.",
  "8 \u6CE2 \u2022 \u55AE\u8DEF \u2022 \u971C\u5CA9\u5DE8\u50CF": "8 waves \xB7 Single lane \xB7 Froststone Colossus",
  "\u6230\u8853\u5EFA\u8B70\uFF1A\u9996\u6CE2\u65A5\u5019\u8ACB\u512A\u5148\u5EFA\u9020\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\uFF1B\u65CB\u5203\u6A5F\u95DC\u5C6C\u7834\u7532\u8F14\u52A9\u5854\uFF0C\u55AE\u9760\u9CF4\u9418\u81FA\uFF0B\u65CB\u5203\u6A5F\u95DC\u7121\u6CD5\u6514\u4E0B\u9577\u968A\u65A5\u5019\u3002": "Open with an Arrow Tower. Blade Wheels strip armor, but a Bell Shrine and Blade Wheel alone will not stop the scouts.",
  "\u958B\u5C40\u5EFA\u8B70\u5148\u7BC9\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\u524B\u5236\u65A5\u5019\uFF08\u9CF4\u9418\uFF0B\u65CB\u5203\u96E3\u7368\u64CB\u9996\u6CE2\uFF09\uFF1B\u5012\u6578\u5F8C\u6575\u8ECD\u6703\u81EA\u52D5\u4F86\u8972": "Open with an Arrow Tower against scouts. The first wave starts automatically after the countdown.",
  \u971C\u5CA9\u5DE8\u50CF: "Froststone Colossus",
  \u98A8\u96EA\u51F1\u65CB: "Victory in the Snow",
  "\u516B\u6CE2\u5BD2\u6F6E\u8207\u971C\u5CA9\u5DE8\u50CF\u5DF2\u88AB\u5FB9\u5E95\u64CA\u9000\uFF0C\u71C8\u57CE\u6696\u706B\u9577\u660E\u4E0D\u6EC5\uFF01": "All eight waves and the Froststone Colossus are defeated. The bastion lanterns burn on.",
  \u71C8\u57CE\u5931\u5B88: "Bastion Lost",
  "\u5BD2\u6F6E\u885D\u7834\u4E86\u71C8\u57CE\u4E3B\u9580\u3002\u8ABF\u6574\u7BAD\u6A13\u3001\u971C\u71C8\u3001\u843D\u96F7\u3001\u65CB\u5203\u8207\u9CF4\u9418\u9663\u578B\u518D\u6230\u4E00\u6B21\uFF01": "The frost horde breached the gate. Try a new mix of Arrow Towers, Frost Lanterns, lightning, blades and bells.",
  \u93E1\u6E56\u68E7\u6A4B: "Mirror Lake Trestle",
  "\u96D9\u6E21\u53E3\u6728\u68E7\u6A4B\u5206\u8DEF\u9032\u903C\uFF0C\u65BC\u532F\u5FC3\u6C34\u69AD\u5408\u6D41\uFF01\u5584\u7528\u516D\u5EA7\u5206\u8DEF\u58A9\u53F0\u8207\u5169\u5EA7\u532F\u6D41\u6A1E\u7D10\uFF0C\u7834\u89E3\u4E94\u6CE2\u63DB\u8DEF\u593E\u64CA\u3002": "Two timber bridges converge at the lakeside pavilion. Use six lane platforms and two shared platforms to stop five shifting attacks.",
  "5 \u6CE2 \u2022 \u96D9\u8DEF\u532F\u6D41 \u2022 \u6230\u8853\u8B0E\u984C": "5 waves \xB7 Two converging lanes \xB7 Tactical",
  "\u6230\u8853\u5EFA\u8B70\uFF1A\u9996\u6CE2\u5317\u8DEF\u65A5\u5019\u8ACB\u5148\u914D\u7F6E\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\uFF1B\u65CB\u5203\u6A5F\u95DC\u70BA\u7834\u7532\u8F14\u52A9\u5854\uFF0C\u7559\u5F85\u91CD\u7532\u6216\u532F\u6D41\u53E3\u642D\u914D\u8F38\u51FA\u5854\u4F7F\u7528\u3002": "Open with an Arrow Tower on the north lane. Save Blade Wheels for armor at the junction and pair them with damage towers.",
  "\u7559\u610F\u4E0A\u65B9\u4F86\u8972\u8DEF\u7DDA\u5716\u793A\uFF01\u958B\u5C40\u5148\u65BC\u5317\u8DEF\u7BC9\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\u524B\u65A5\u5019\uFF0C\u52FF\u55AE\u9760\u9CF4\u9418\uFF0B\u65CB\u5203": "Watch the lane icons. Build an Arrow Tower on the north bridge first.",
  \u93E1\u6E56\u5B89\u703E: "Mirror Lake Secured",
  "\u4E94\u6CE2\u96D9\u8DEF\u5947\u8972\u5DF2\u65BC\u6C34\u69AD\u524D\u5168\u6578\u74E6\u89E3\uFF0C\u93E1\u6E56\u9577\u6A4B\u71C8\u706B\u4F9D\u820A\u6EAB\u67D4\u9577\u660E\uFF01": "All five assaults fell at the pavilion. The lakeside lanterns still glow.",
  \u68E7\u6A4B\u5931\u5B88: "Trestle Lost",
  "\u6575\u8ECD\u7A81\u7834\u4E86\u6C34\u69AD\u8207\u68E7\u6A4B\u9632\u7DDA\u3002\u8A66\u8457\u642D\u914D\u65CB\u5203\u7834\u7532\u3001\u9CF4\u9418\u63D0\u901F\u8207\u532F\u6D41\u9632\u7DDA\u518D\u6230\uFF01": "The enemy broke through. Pair armor break with Bell Shrine buffs and concentrate damage at the junction.",
  \u7D05\u6885\u53E4\u95DC: "Red Plum Pass",
  "\u5317\u5EAD\u9577\u968E\u6B63\u9053\u8CAB\u7A7F\u5169\u5EA7\u4E7E\u77F3\u7515\u57CE\u76F4\u901A\u6731\u6F06\u95DC\u9580\uFF1B\u897F\u5074\u6DF1\u5CFD\u6377\u5F91\u65BC\u7B2C 3 \u6CE2\u958B\u555F\u4E26\u65BC\u9580\u524D\u5408\u6D41\uFF01\u4E5D\u5EA7\u7BC9\u53F0\u517C\u9867\u9060\u5C04\u3001\u5074\u7FFC\u4F0F\u64CA\u8207\u7D42\u672B\u5171\u9632\u3002": "The east stair crosses two stone courtyards to the gate. A western ravine opens in wave 3 and joins the main road. Nine platforms cover both approaches.",
  "6 \u6CE2 \u2022 \u6771\u968E\u897F\u5CFD \u2022 \u7D05\u7FBD\u93AE\u95DC\u8005": "6 waves \xB7 East stair and west ravine \xB7 Redfeather Warden",
  "\u6230\u8853\u5EFA\u8B70\uFF1A\u958B\u5C40\u5148\u65BC\u6771\u968E\u300C\u6771\u95DC\u521D\u671B\u53F0\u300D\u7BC9\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\u6514\u622A\u65A5\u5019\uFF08\u52FF\u55AE\u9760\u9CF4\u9418\uFF0B\u65CB\u5203\uFF09\uFF0C\u4E26\u9810\u7559\u897F\u5CFD\u4F0F\u5175\u53F0\u9632\u5099\u7B2C 3 \u6CE2\u5947\u8972\u3002": "Build an Arrow Tower at East Watch to stop scouts. Reserve a western platform for the wave 3 ambush.",
  "\u958B\u5C40\u5148\u65BC\u6771\u968E\u7BC9\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\u524B\u65A5\u5019\uFF1B\u897F\u5CFD\u4F0F\u9053\uFF08\u5DE6\u4E0B\u7425\u73C0\u6A19\u8A18\uFF09\u5C07\u65BC\u7B2C 3 \u6CE2\u958B\u555F\uFF01": "Open with an Arrow Tower on the east stair. The amber-marked western ravine opens in wave 3.",
  \u7D05\u7FBD\u93AE\u95DC\u8005: "Redfeather Warden",
  \u53E4\u95DC\u91CD\u660E: "Red Plum Pass Secured",
  "\u7D05\u7FBD\u93AE\u95DC\u8005\u8207\u96D9\u7DDA\u5BD2\u8ECD\u7686\u5DF2\u6557\u9000\uFF0C\u7D05\u6885\u53E4\u95DC\u6731\u9580\u6696\u71C8\u6620\u7167\u9577\u968E\u5B89\u7136\u7121\u6059\uFF01": "The Redfeather Warden and both attack columns are defeated. The lanterns at the crimson gate glow on.",
  \u53E4\u95DC\u5931\u5B88: "Red Plum Pass Lost",
  "\u6575\u8ECD\u653B\u7834\u4E86\u7D05\u6885\u53E4\u95DC\u6731\u6F06\u5927\u9580\u3002\u8A66\u8457\u65BC\u6771\u968E\u65E9\u6BB5\u8A2D\u7BAD\u6A13\u3001\u897F\u5CFD\u88DC\u971C\u71C8\u8207\u7BAD\u6A13\u3001\u9580\u524D\u914D\u65CB\u5203\u7834\u7532\u518D\u6230\uFF01": "Build Arrow Towers early on the east stair, add a Frost Lantern in the ravine and use a Blade Wheel at the gate.",
  \u7AF9\u5F91\u75BE\u5F71\u65A5\u5019: "Bamboo trail scouts",
  \u7BAD\u6A13\u6CBF\u5F4E\u4F4D\u91CD\u8907\u96C6\u706B: "Arrow Towers can fire at the same groups around the bends",
  \u7FE0\u7532\u5148\u92D2\u8B77\u8DEF: "Jade vanguard advance",
  "\u9707\u5C71\u7832\u53EF\u6253\u6210\u968A\u5148\u92D2\uFF0C\u66DC\u967D\u93E1\u524B\u91CD\u7532": "Use a Mortar against groups and a Sun Mirror against armor",
  \u5730\u87EC\u7A74\u4F0F\u7A81\u8972: "Burrowing ambush",
  \u93AE\u9B42\u7B26\u53F0\u53EF\u63ED\u9732\u6F5B\u5730\u4F0F\u5175: "Spirit Seals reveal burrowers",
  \u7FE0\u7532\u593E\u5E36\u88C2\u5B62: "Jade armor escorts splitters",
  \u7B49\u5B62\u9AD4\u88C2\u958B\u518D\u4EE5\u843D\u96F7\u6E05\u5834: "Use Storm Altars after the beetles split",
  \u7AF9\u9B41\u91CD\u7532\u7834\u95DC: "The Bamboo Sentinel attacks",
  "\u66DC\u967D\u93E1\u5C0D\u4ED8\u7AF9\u9B41\u91CD\u7532\uFF1B\u7834\u9632\u671F\u96C6\u4E2D\u8F38\u51FA": "Use Sun Mirrors against armor and focus fire when it breaks",
  "\u5357\u7210\u65A5\u5019\uFF0C\u5317\u7926\u5148\u92D2": "South scouts, north vanguard",
  "\u5357\u5317\u53E3\u5404\u6709\u4E00\u968A\uFF0C\u5169\u7DDA\u90FD\u7559\u706B\u529B": "Cover both entrances",
  "\u5317\u7DDA\u539A\u7532\uFF0C\u5357\u7DDA\u88C2\u5B62": "North armor, south splitters",
  \u7832\u5F48\u53EF\u540C\u6642\u58D3\u5236\u7D50\u968A\u7926\u5175: "Mortar shells hit clustered miners",
  \u7210\u5320\u6148\u91AB\u8DDF\u968A: "Forge healers join the march",
  "\u6BD2\u50B7\u6291\u5236\u540C\u968A\u6CBB\u7642\uFF0C\u5148\u524A\u91AB\u5175": "Use poison to reduce healing or focus the healers",
  "\u6398\u571F\u8755\u706B\uFF0C\u9727\u7FBD\u593E\u653B": "Burrowers and gliders flank",
  "\u7B26\u53F0\u63ED\u9732\u5730\u5E95\u4F0F\u5175\uFF1B\u971C\u71C8\u7559\u6162\u706B\u7DDA": "Reveal burrowers with a Spirit Seal and slow the ground push with frost",
  "\u7194\u9444\u5DE8\u76E3\uFF0C\u5317\u7926\u589E\u63F4": "Molten Overseer and north reinforcements",
  "\u7B26\u53F0\u5C01\u4F4F\u9996\u9818\u53EC\u7FA4\uFF0C\u9707\u5C71\u7832\u540C\u843D\u96F7\u6E05\u589E\u63F4": "Use Spirit Seals to block summons. Mortars and lightning clear reinforcements",
  \u98A8\u68E7\u5169\u53E3\u65A5\u5019: "Scouts on both sky walks",
  \u77F3\u53F0\u540C\u6642\u671B\u4F4F\u5317\u5357\u6728\u6A4B: "Central platforms cover both bridges",
  \u96F2\u7FD4\u98DB\u7FFC\u51FA\u73FE: "Gliders over the clouds",
  \u5FA1\u98A8\u5E61\u514B\u5236\u7A7A\u4E2D\u76EE\u6A19: "Wind Banners counter airborne enemies",
  \u5FEB\u7FFC\u8B77\u9001\u5F15\u98A8\u9F13: "Gliders escort war drummers",
  "\u5FA1\u98A8\u5E61\u6514\u98DB\u7FFC\uFF0C\u7B26\u53F0\u53EF\u5C01\u4F4F\u9F13\u624B": "Use Wind Banners against gliders and Spirit Seals against drummers",
  "\u5169\u6A4B\u9023\u885D\uFF0C\u9F13\u8072\u8D81\u52E2": "Drums drive a twin-bridge charge",
  \u971C\u71C8\u5854\u5C07\u63D0\u901F\u968A\u4F0D\u91CD\u65B0\u62C9\u958B: "Frost Lanterns separate the boosted formations",
  \u5B64\u9DB4\u4F7F\u9060\u5F81: "The Crane Windcaller attacks",
  "\u5FA1\u98A8\u5E61\u514B\u9996\u9818\u75BE\u9663\uFF0C\u7B26\u53F0\u53EF\u5C01\u4F4F\u9F13\u98A8": "Wind Banners blunt the rush; Spirit Seals can suppress it",
  "\u5317\u5824\u65A5\u5019\uFF0C\u5357\u6FA4\u88C2\u5B62": "North scouts, south splitters",
  "\u5169\u8DEF\u5165\u9598\uFF0C\u512A\u5148\u5728\u532F\u6D41\u53E3\u7E8C\u529B": "Reinforce the junction before both lanes meet",
  \u8606\u5F71\u4F0F\u5175\u63DB\u7DDA: "Reed-bank ambush",
  "\u5169\u500B\u8606\u8DEF\u53E3\u90FD\u6709\u6F5B\u5730\u4F0F\u5175\uFF1B\u7B26\u53F0\u53EF\u63ED\u9732": "Burrowers use both entrances. Reveal them with Spirit Seals",
  \u6FA4\u5FC3\u85E5\u5E2B\u96C6\u7D50: "Marsh healers assemble",
  \u5206\u5169\u7DDA\u7528\u6BD2\u50B7\u58D3\u4F4E\u6CBB\u7642: "Use poison on both lanes to cut healing",
  \u534A\u9014\u98DB\u7FFC\u7A7F\u6FA4: "Gliders cross the marsh",
  "\u5916\u5824\u914D\u7F6E\u5FA1\u98A8\u5E61\uFF1B\u7B26\u53F0\u63ED\u9732\u5730\u9762\u4F0F\u5175": "Place Wind Banners by the outer dike and reveal burrowers with Spirit Seals",
  \u6CE5\u6FA4\u64C2\u9F13\u7A81\u570D: "War drums in the mud",
  "\u5BC6\u96C6\u90E8\u968A\u6015\u7832\uFF1B\u6BD2\u5854\u7559\u7D66\u91AB\u5175": "Mortars punish dense groups. Keep poison on the healers",
  "\u8606\u738B\u62AC\u6F6E\uFF0C\u88C2\u5B62\u518D\u8D77": "The Tide King rallies splitters",
  "\u7B26\u53F0\u5C01\u53EC\u63F4\uFF1B\u843D\u96F7\u6E05\u5C0F\u602A\uFF0C\u9996\u9818\u7834\u7DBB\u518D\u96C6\u706B": "Block summons with Spirit Seals and clear adds with lightning",
  \u77F3\u6901\u88C2\u5B62\u548C\u65A5\u5019: "Crypt splitters and scouts",
  "\u88C2\u5B62\u4EA1\u5F8C\u518D\u5206\u88C2\uFF0C\u5B88\u597D\u8F49\u89D2": "Guard the turns; beetles split when defeated",
  \u51A5\u5ECA\u6F5B\u5730\u63DB\u7DDA: "Burrowers switch galleries",
  \u5169\u5074\u9577\u5ECA\u7528\u7B26\u53F0\u63ED\u9732\u4F0F\u5175: "Use Spirit Seals to reveal them in both long corridors",
  \u93E1\u76FE\u63A9\u8B77\u51A5\u91AB: "Mirror guards escort crypt healers",
  "\u6BD2\u5854\u58D3\u6CBB\u7642\uFF0C\u7834\u7532\u5854\u7559\u5C0D\u93E1\u76FE": "Poison counters healing; use Blade Wheels to break mirror armor",
  \u53E4\u9F13\u62C9\u5FEB\u51B7\u71C8\u4F0F\u7DDA: "Drums speed up the crypt ambush",
  \u7832\u53F0\u6D88\u6EC5\u5BC6\u96C6\u7A81\u64CA\u968A: "Mortars clear dense assault groups",
  \u4E03\u91CD\u77F3\u9580\u91CD\u7532: "Heavy armor at the seventh gate",
  "\u66DC\u967D\u93E1\u5C0D\u9AD8\u8840\u91CF\u5B88\u885B\uFF1B\u5FA1\u98A8\u5E61\u5B88\u98DB\u7FFC": "Use Sun Mirrors against armored guards and Wind Banners against flyers",
  \u93AE\u9675\u77F3\u885B\u9589\u7532: "The Tombstone Guardian closes its armor",
  "\u66DC\u967D\u93E1\u5C0D\u4ED8\u9589\u7532\uFF0C\u77F3\u885B\u9732\u6838\u6642\u518D\u96C6\u706B": "Use Sun Mirrors against armor and focus the exposed core",
  \u96D9\u574A\u5DE1\u8072: "Patrols in both wards",
  \u5148\u7A69\u4F4F\u5169\u689D\u9032\u57CE\u8DEF: "Hold both approaches into the city",
  "\u5357\u5DF7\u88C2\u5B62\uFF0C\u5317\u8857\u93E1\u76FE": "South splitters, north mirror guards",
  "\u9023\u96F7\u6536\u5B62\u5B50\uFF0C\u65CB\u5203\u62C6\u93E1\u7532": "Lightning clears the splitters; blades break mirror armor",
  \u98DB\u7FFC\u968A\u7A7F\u71C8\u9663: "Gliders through the lanterns",
  \u5169\u8DEF\u7528\u5FA1\u98A8\u5E61\u5C0D\u7A7A: "Use Wind Banners on both streets",
  \u5BAE\u9580\u539A\u7532\u91AB\u968A: "Armored medics at the palace",
  "\u6291\u5236\u91AB\u5175\u6CBB\u7642\uFF0C\u518D\u7528\u66DC\u967D\u93E1\u653B\u539A\u7532": "Suppress healing, then focus armored enemies with Sun Mirrors",
  \u5317\u8857\u4E09\u5C64\u4F0F\u64CA: "Triple ambush on the north street",
  "\u7B26\u53F0\u63ED\u9732\u6F5B\u5730\uFF0C\u7832\u5854\u6253\u6210\u5718\u968A\u4F0D": "Spirit Seals reveal burrowers while mortars clear their groups",
  \u5FA1\u8857\u98DB\u7532\u7E3D\u653B: "Final assault on the imperial road",
  "\u5FA1\u98A8\u5E61\u653B\u98DB\u7FFC\uFF0C\u7B26\u53F0\u53EF\u5C01\u4F4F\u9F13\u540C\u91AB": "Wind Banners counter gliders; Spirit Seals suppress healing and drums",
  \u7981\u8ECD\u7763\u738B\u6230\u9F13: "The Marshal sounds its war drum",
  "\u5FA1\u98A8\u5E61\u524B\u9996\u9818\u75BE\u9663\uFF0C\u7B26\u53F0\u5C01\u4F4F\u9F13\u98A8": "Use Wind Banners or Spirit Seals to blunt the boss rush",
  \u5169\u9053\u5148\u92D2\u5171\u9032: "Vanguard on both trails",
  "\u8FD1\u53E3\u5148\u901F\u5C04\uFF0C\u7832\u9663\u8B77\u5169\u7FFC\u4E2D\u6BB5": "Open with rapid fire and support both routes with mortars",
  \u96F7\u9053\u7834\u77F3\u8207\u88C2\u5B62: "Thunder road splitters",
  \u843D\u96F7\u6355\u6349\u5206\u88C2\u5F8C\u7684\u5C0F\u7FA4: "Chain lightning catches smaller enemies after they split",
  \u4F0F\u5175\u8207\u9060\u7FFC\u540C\u95D6: "Burrowers and gliders advance",
  "\u7B26\u53F0\u63ED\u9732\u6F5B\u5730\uFF0C\u5FA1\u98A8\u5E61\u5B88\u7A7A": "Reveal burrowers with Spirit Seals and use Wind Banners against gliders",
  "\u98A8\u9698\u64C2\u9F13\uFF0C\u91AB\u5175\u58D3\u9663": "War drums and healers at the pass",
  "\u7528\u6E1B\u7642\u6291\u5236\u88DC\u7D66\uFF0C\u52FF\u8B93\u9F13\u624B\u904E\u4E2D\u6A4B": "Reduce healing and stop drummers before the central bridge",
  \u5C71\u53E3\u88C2\u5B62\u8207\u98DB\u7FFC: "Splitters and gliders at the gate",
  \u5C0D\u7A7A\u540C\u7BC4\u570D\u5854\u4EA4\u53C9\u5C01\u9396\u532F\u6D41: "Overlap your splash damage and anti-air near the junction",
  \u96D9\u8DEF\u91CD\u76FE\u9589\u9396: "Twin shield columns",
  \u7834\u7532\u548C\u66DC\u967D\u9060\u5C04\u5148\u6253\u539A\u76FE: "Use armor break and long-range Sun Mirrors against heavy shields",
  \u96F7\u5EAD\u7E3D\u653B: "Assault on the Thunder Court",
  "\u7832\u706B\u58D3\u7FA4\uFF1B\u7B26\u53F0\u63ED\u9732\u3001\u5FA1\u98A8\u5E61\u5C0D\u7A7A": "Mortars clear crowds. Bring Spirit Seals and Wind Banners for special enemies",
  \u96F7\u7344\u93AE\u738B\u64F2\u4EE4: "The Thunder Gaoler gives the signal",
  "\u66DC\u967D\u93E1\u514B\u96F7\u7532\uFF1B\u6838\u5FC3\u7834\u9632\u6642\u5168\u529B\u96C6\u706B": "Sun Mirrors hurt thunder armor. Focus the core when it opens",
  "\u65A5\u5019 \xD710": "Scouts \xD710",
  "\u7A7F\u96F2\u7BAD\u6A13\u901F\u5C04\uFF08\u52FF\u55AE\u9760\u9CF4\u9418\uFF0B\u65CB\u5203\uFF09": "Open with an Arrow Tower rather than bells and blades alone",
  "\u65A5\u5019 \xD78 \u2022 \u76FE\u885B \xD74": "Scouts \xD78 \xB7 Shield Guards \xD74",
  "\u843D\u96F7\uFF0F\u65CB\u5203\u7834\u7532": "Use lightning or break armor with blades",
  "\u7FA4\u87F2 \xD716 \u2022 \u65A5\u5019 \xD76": "Frost Swarm \xD716 \xB7 Scouts \xD76",
  \u843D\u96F7\u6E05\u7FA4: "Use chain lightning on groups",
  "\u93E1\u76FE\u885B \xD72 \u2022 \u76FE\u885B \xD74 \u2022 \u7FA4\u87F2 \xD712": "Mirror Guards \xD72 \xB7 Shield Guards \xD74 \xB7 Frost Swarm \xD712",
  \u65CB\u5203\u7834\u7532\u8F14\u52A9: "Blade Wheels break armor",
  "\u9727\u7FBD\u7378 \xD73 \u2022 \u93E1\u76FE\u885B \xD73 \u2022 \u76FE\u885B \xD75": "Mist Beasts \xD73 \xB7 Mirror Guards \xD73 \xB7 Shield Guards \xD75",
  \u971C\u71C8\u7DE9\u901F\u6291\u885D: "Frost Lanterns slow charging beasts",
  "\u9727\u7FBD\u7378 \xD74 \u2022 \u93E1\u76FE\u885B \xD74 \u2022 \u7FA4\u87F2 \xD720": "Mist Beasts \xD74 \xB7 Mirror Guards \xD74 \xB7 Frost Swarm \xD720",
  "\u843D\u96F7\uFF0B\u971C\u71C8\u63A7\u5834": "Combine chain lightning with frost",
  "\u93E1\u76FE\u885B \xD75 \u2022 \u9727\u7FBD\u7378 \xD75 \u2022 \u76FE\u885B \xD79": "Mirror Guards \xD75 \xB7 Mist Beasts \xD75 \xB7 Shield Guards \xD79",
  "\u9CF4\u9418\u63D0\u901F\uFF0B\u65CB\u5203\u7834\u7532": "Buff nearby towers with a bell and break armor with blades",
  "\u971C\u5CA9\u5DE8\u50CF\uFF08\u9996\u9818\uFF09\u2022 \u93E1\u76FE\uFF0F\u9727\u7FBD\u8B77\u885B": "Froststone Colossus \xB7 Mirror Guards and Mist Beasts",
  "\u7834\u9632\u671F\u7BAD\u6A13\uFF0B\u843D\u96F7\u96C6\u706B": "Focus the exposed core with arrows and lightning",
  "\u5317\u8DEF\u8A66\u63A2\uFF1A\u65A5\u5019 \xD78": "North bridge: Scouts \xD78",
  "\u5357\u8DEF\u7834\u6D6A\uFF1A\u93E1\u76FE\u885B \xD71 \u2022 \u76FE\u885B \xD72 \u2022 \u65A5\u5019 \xD76": "South bridge: Mirror Guard \xD71 \xB7 Shield Guards \xD72 \xB7 Scouts \xD76",
  "\u96D9\u6A4B\u9F4A\u9032\uFF1A\u7FA4\u87F2 \xD716 \u2022 \u93E1\u76FE\u885B \xD72": "Both bridges: Frost Swarm \xD716 \xB7 Mirror Guards \xD72",
  "\u843D\u96F7\u6E05\u7FA4\uFF0B\u532F\u6D41\u5B88\u5099": "Use lightning at the junction",
  "\u5357\u5317\u8F2A\u653B\uFF1A\u9727\u7FBD\u7378 \xD74 \u2022 \u93E1\u76FE\u885B \xD72": "Alternating lanes: Mist Beasts \xD74 \xB7 Mirror Guards \xD72",
  "\u93E1\u6E56\u6C7A\u6230\uFF1A\u96D9\u8DEF\u7E3D\u653B \u2022 \u93E1\u76FE \xD74 \u2022 \u9727\u7FBD \xD74": "Lake finale: Mirror Guards \xD74 \xB7 Mist Beasts \xD74",
  "\u9CF4\u9418\uFF0B\u65CB\u5203\uFF0B\u6C34\u69AD\u96C6\u706B": "Buff and break armor near the pavilion",
  "\u6771\u968E\u65A5\u5019 \xD79\uFF08\u897F\u5CFD\u7B2C3\u6CE2\u958B\u555F\uFF09": "East scouts \xD79 \xB7 West ravine opens in wave 3",
  "\u6771\u968E\u91CD\u7532\uFF1A\u76FE\u885B \xD73 \u2022 \u93E1\u76FE \xD71 \u2022 \u65A5\u5019 \xD75": "East armor: Shield Guards \xD73 \xB7 Mirror Guard \xD71 \xB7 Scouts \xD75",
  "\u65CB\u5203\u7834\u7532\uFF0F\u843D\u96F7\uFF08\u4E0B\u6CE2\u897F\u5CFD\u555F\u52D5\uFF01\uFF09": "Use blades or lightning; the west ravine opens next",
  "\u897F\u5CFD\u958B\u555F\uFF1A\u65A5\u5019 \xD76\u30FB\u9727\u7FBD \xD72 \uFF0B \u6771\u968E\u7FA4\u87F2 \xD78": "West: Scouts \xD76 and Mist Beasts \xD72 \xB7 East: Frost Swarm \xD78",
  "\u897F\u5CFD\u7BAD\u6A13\uFF0B\u971C\u71C8\u7DE9\u901F": "Cover the west with arrows and frost",
  "\u96D9\u7DDA\u6DF7\u7DE8\uFF1A\u93E1\u76FE \xD74 \u2022 \u76FE\u885B \xD73 \u2022 \u9727\u7FBD \xD72 \u2022 \u7FA4\u87F2 \xD710": "Mirror Guards \xD74 \xB7 Shield Guards \xD73 \xB7 Mist Beasts \xD72 \xB7 Frost Swarm \xD710",
  "\u843D\u96F7\u6E05\u7FA4\uFF0B\u65CB\u5203\u7834\u7532": "Chain lightning clears crowds while blades break armor",
  "\u91CD\u76FE\u7A81\u9032\uFF1A\u93E1\u76FE \xD75 \u2022 \u76FE\u885B \xD74 \u2022 \u9727\u7FBD \xD76": "Heavy push: Mirror Guards \xD75 \xB7 Shield Guards \xD74 \xB7 Mist Beasts \xD76",
  "\u971C\u71C8\u6291\u885D\uFF0B\u65CB\u5203\u7834\u7532\uFF0B\u9CF4\u9418\u63D0\u901F": "Slow with frost, break armor, and buff towers with a bell",
  "\u7D05\u7FBD\u93AE\u95DC\u8005\uFF08\u9996\u9818\uFF09\uFF0B \u897F\u5CFD\u9727\u7FBD\u7A81\u9032": "Redfeather Warden \xB7 Mist Beasts in the west",
  "\u65CB\u5203\u7834\u7532\u30FB\u971C\u71C8\u7DE9\u901F\u30FB\u7834\u9632\u671F\u96C6\u706B": "Break armor, slow with frost and focus the exposed boss",
  \u9752\u7AF9\u5916\u54E8: "Bamboo Outpost",
  \u5C71\u5F91\u65E9\u9632: "Trail Lookout",
  \u5317\u9A5B\u77F3\u58A9: "North Road Pillar",
  \u77F3\u968E\u5148\u92D2: "Stone Stair Vanguard",
  \u56DE\u98A8\u53F0: "Wind Platform",
  \u66F2\u5F91\u8F49\u89D2: "Winding Turn",
  \u7AF9\u5F71\u5F8C\u885B: "Bamboo Rearguard",
  \u95DC\u9580\u5357\u7FFC: "South Gate Wing",
  \u53E4\u9053\u77AD\u81FA: "Old Road Watch",
  \u5357\u7210\u5916\u67B6: "South Forge Scaffold",
  \u7194\u9435\u68E7\u53F0: "Foundry Trestle",
  \u5317\u7926\u521D\u54E8: "North Mine Watch",
  \u5317\u5CA9\u9AD8\u53F0: "North Ridge Platform",
  \u7210\u908A\u77AD\u53F0: "Forge Lookout",
  \u9435\u6A4B\u4E2D\u6A1E: "Iron Bridge Junction",
  \u96D9\u8DEF\u706B\u53E3: "Twin Flues",
  \u8D64\u7210\u5B88\u53F0: "Cinnabar Guard Post",
  \u7926\u9580\u5074\u5854: "Mine Gate Flank",
  \u5357\u68E7\u521D\u671B: "South Skywalk",
  \u96F2\u6E21\u7D22\u6A4B: "Cloud Crossing",
  \u5317\u5D16\u807D\u98A8: "North Wind Cliff",
  \u5317\u98A8\u5DD6\u81FA: "North Cliff Platform",
  \u5169\u6A4B\u6CD5\u58C7: "Twin Bridge Altar",
  \u61F8\u7A7A\u6CD5\u5EA7: "High Shrine",
  \u89C0\u661F\u5074\u81FA: "Stargazer Platform",
  \u9053\u89C0\u524D\u57D5: "Temple Approach",
  \u6BBF\u9580\u5916\u885B: "Outer Temple Guard",
  \u5317\u6FA4\u671B\u81FA: "North Marsh Watch",
  \u8606\u8569\u5317\u5EA7: "North Reed Platform",
  \u5357\u6FA4\u671B\u81FA: "South Marsh Watch",
  \u6728\u6A4B\u5357\u5EA7: "South Boardwalk",
  \u8606\u9593\u4E2D\u81FA: "Reed Center",
  \u6FA4\u5FC3\u70AE\u4F4D: "Marsh Mortar Post",
  \u6C34\u5BE8\u5317\u5074: "Stockade North",
  \u6C34\u9598\u5357\u5074: "South Floodgate",
  \u5BE8\u9580\u5F29\u4F4D: "Gate Crossbow Post",
  \u672B\u6BB5\u77AD\u81FA: "Final Lookout",
  \u77F3\u6901\u524D\u5BA4: "Sarcophagus Antechamber",
  \u6C89\u9675\u6A6B\u5ECA: "Burial Gallery",
  \u51B7\u71C8\u5165\u53E3: "Cold Lantern Entrance",
  \u5BD2\u77F3\u5893\u5ECA: "Froststone Passage",
  \u4E2D\u6BBF\u77F3\u67F1: "Central Hall Pillar",
  \u51A5\u71ED\u81FA\u5EA7: "Crypt Lantern Platform",
  \u53E4\u9675\u6298\u8FD4: "Necropolis Bend",
  \u77F3\u885B\u9577\u58A9: "Stone Guard Dais",
  \u5C01\u9675\u5F8C\u5EA7: "Sealed Tomb Rear",
  \u7D42\u9580\u5916\u53F0: "Inner Gate Approach",
  \u5317\u8857\u524D\u6A13: "North Street Watch",
  \u6731\u96C0\u8857\u53E3: "Vermilion Junction",
  \u5357\u5DF7\u524D\u6A13: "South Alley Watch",
  \u5357\u8857\u5F29\u9663: "South Crossbow Post",
  \u9418\u6A13\u4EA4\u53C9\u53E3: "Bell Tower Crossing",
  \u5FA1\u8857\u5074\u574A: "Imperial Street Flank",
  \u7D2B\u91D1\u5DF7\u5916: "Gilded Alley",
  \u7687\u9580\u4E0B\u81FA: "Palace Gate Platform",
  \u5167\u57CE\u71C8\u5EA7: "Inner Lantern Post",
  \u7687\u57CE\u672B\u81FA: "City Rearguard",
  \u96F7\u5D16\u5317\u9996: "North Thunder Cliff",
  \u88C2\u98A8\u6A4B\u81FA: "Windbreak Bridge",
  \u5357\u5DBA\u524D\u92D2: "South Ridge Vanguard",
  \u61F8\u5D16\u5357\u5EA7: "South Cliff Platform",
  \u96D9\u5CF0\u5019\u98A8: "Twin Peaks Watch",
  \u5929\u9580\u4E2D\u6A1E: "Thundergate Junction",
  \u96F7\u81FA\u61F8\u58C1: "Thunder Platform",
  \u6298\u8C37\u5F8C\u81FA: "Ravine Rearguard",
  \u672B\u57CE\u80CC\u98A8: "Leeward Watch",
  \u5929\u9580\u5916\u810A: "Outer Citadel Ridge",
  \u5317\u5DBA\u54E8\u53F0: "North Ridge Watch",
  \u96EA\u5761\u9AD8\u53F0: "Snow Slope Platform",
  \u6771\u5D16\u7BC9\u53F0: "East Cliff Platform",
  \u4E2D\u5EAD\u8981\u885D: "Courtyard Junction",
  \u5BD2\u8C37\u5167\u53F0: "Inner Ravine",
  \u897F\u5DBA\u8F49\u89D2: "West Ridge Turn",
  \u4E0B\u5761\u77F3\u53F0: "Downhill Platform",
  \u9580\u524D\u885B\u53F0: "Gate Guard Post",
  \u5357\u57A3\u671B\u53F0: "South Wall Lookout",
  "\u5317\u5CB8\u6A4B\u982D (\u5317\u8DEF)": "North Bank (North)",
  "\u5317\u68E7\u66F2\u58A9 (\u5317\u8DEF)": "North Trestle Bend (North)",
  "\u7FE0\u5DBC\u5317\u54E8 (\u5317\u8DEF)": "Jade Isle Watch (North)",
  "\u5357\u6C40\u6A4B\u982D (\u5357\u8DEF)": "South Bank (South)",
  "\u5357\u68E7\u6708\u58A9 (\u5357\u8DEF)": "Moon Trestle (South)",
  "\u5BD2\u6C40\u5357\u54E8 (\u5357\u8DEF)": "Cold Shore Watch (South)",
  "\u532F\u6D41\u524D\u6A1E (\u96D9\u8DEF\u5171\u7528)": "Bridge Junction (Shared)",
  "\u6C34\u69AD\u5F8C\u885B (\u96D9\u8DEF\u5171\u7528)": "Pavilion Rearguard (Shared)",
  "\u6771\u95DC\u521D\u671B\u53F0 (\u6771\u6B63\u9053)": "East Watch (East)",
  "\u4E0A\u7515\u77F3\u53F0 (\u6771\u6B63\u9053)": "Upper Barbican (East)",
  "\u6885\u5F71\u8F49\u89D2\u53F0 (\u6771\u6B63\u9053)": "Plumshade Bend (East)",
  "\u4E8C\u7515\u5167\u5EAD\u53F0 (\u4E2D\u6A1E)": "Inner Courtyard (Center)",
  "\u897F\u5CFD\u4F0F\u5175\u53F0 (\u897F\u5CFD\u9053)": "West Ravine Ambush (West)",
  "\u897F\u5D16\u65B7\u5F8C\u53F0 (\u897F\u5CFD\u9053)": "West Cliff Rearguard (West)",
  "\u5408\u6D41\u93AE\u77F3\u53F0 (\u5408\u6D41\u524D)": "Junction Watch (Before Merge)",
  "\u6731\u9580\u5317\u885B\u53F0 (\u5408\u6D41\u5F8C)": "Crimson Gate North (After Merge)",
  "\u6731\u9580\u5357\u8B77\u53F0 (\u5408\u6D41\u5F8C)": "Crimson Gate South (After Merge)",
  \u9707\u5C71\u7832: "Siege Mortar",
  \u9060\u7A0B\u5EF6\u6642\u7206\u7834: "Long-range delayed blast",
  "\u7FA4\u6575\u30FB\u5206\u88C2": "Crowds \xB7 Splitters",
  \u9707\u5C71\u9676\u7832: "Ceramic Mortar",
  "\u7832\u5F48\u5EF6\u6642\u843D\u5730\uFF0C\u70B8\u50B7\u5708\u5167\u5730\u9762\u6575\u8ECD\uFF1B\u98DB\u884C\u6575\u8ECD\u53EA\u53D7\u5C11\u91CF\u50B7\u5BB3\u3002": "Shells land after a short delay and damage nearby ground units. Airborne enemies take less damage.",
  \u8D64\u7210\u81FC\u70AE: "Cinnabar Mortar",
  "\u88DD\u85E5\u5347\u7D1A\uFF0C\u7206\u70B8\u76F4\u5F91\u52A0\u5927\uFF0C\u5C0D\u5217\u968A\u91CD\u7532\u6709\u6548\u3002": "A larger blast hits clustered armor harder.",
  \u5D29\u5DBD\u5DE8\u70AE: "Mountainbreaker Mortar",
  "\u539A\u58C1\u91CD\u70AE\u58D3\u5236\u5927\u7FA4\u6575\u8ECD\uFF0C\u7206\u5FC3\u50B7\u5BB3\u6700\u9AD8\u3002": "Wide bombardment suppresses large groups. Hits hardest at the center.",
  \u9752\u7634\u7F48: "Venom Jar",
  "\u6301\u7E8C\u6BD2\u50B7\u30FB\u7981\u7642": "Poison damage \xB7 Anti-healing",
  "\u85E5\u5E2B\u30FB\u91CD\u7532": "Healers \xB7 Armor",
  \u9752\u7634\u8349\u7F48: "Herbal Venom Jar",
  "\u6BD2\u6C23\u8513\u5EF6\u5230\u76EE\u6A19\u8EAB\u65C1\uFF0C\u6301\u7E8C\u6263\u8840\uFF1B\u53D7\u6BD2\u8005\u7372\u5F97\u5605\u6CBB\u7642\u6E1B\u5C11\u4E03\u6210\u3002": "Poison spreads around the target and cuts healing received by 70%.",
  \u767E\u8349\u6BD2\u9F0E: "Hundred-Herb Cauldron",
  "\u66F4\u5927\u6BD2\u9727\uFF0C\u6301\u7E8C\u6642\u9593\u589E\u52A0\uFF1B\u540C\u985E\u4E2D\u6BD2\u5237\u65B0\u800C\u5514\u758A\u52A0\u3002": "A bigger cloud poisons for longer. Reapplying poison refreshes it instead of stacking.",
  \u842C\u8831\u9752\u9F0E: "Emerald Blight Cauldron",
  "\u6BD2\u6C23\u53EF\u8986\u84CB\u9577\u968A\uFF0C\u5F37\u529B\u524A\u5F31\u91AB\u7642\u652F\u63F4\u3002": "A wide poison cloud shuts down healing across long enemy lines.",
  \u66DC\u967D\u93E1: "Sun Mirror",
  "\u9577\u5C04\u7A0B\u5149\u675F\u30FB\u7834\u9663": "Long-range beam \xB7 Anti-armor",
  "\u98DB\u884C\u30FB\u91CD\u7532\u9996\u9818": "Flyers \xB7 Armored bosses",
  \u66DC\u967D\u9285\u9451: "Bronze Sun Mirror",
  "\u81EA\u52D5\u7784\u6E96\u98DB\u6575\u3001\u91CD\u7532\u540C\u9996\u9818\u4E26\u52A0\u50B7\uFF1B\u4EA6\u53EF\u624B\u52D5\u5207\u63DB\u512A\u5148\u76EE\u6A19\u3002": "Auto prioritizes flyers, armored elites and bosses for extra damage. You can override this in the tower menu.",
  \u6D41\u91D1\u7167\u9B44\u93E1: "Gilded Soul Mirror",
  "\u51DD\u7DF4\u5149\u675F\uFF0C\u5C0D\u9996\u9818\u8B77\u7532\u9663\u66F4\u6709\u6548\u3002": "A stronger beam counters boss armor.",
  \u4E5D\u65E5\u795E\u93E1: "Nine-Sun Mirror",
  "\u9060\u7A0B\u9AD8\u50B7\uFF0C\u6349\u7DCA\u9996\u9818\u7834\u9632\u6642\u96C6\u706B\u3002": "Long-range heavy damage. Focus bosses when their armor breaks.",
  \u5FA1\u98A8\u5E61: "Wind Banner",
  "\u77ED\u8DDD\u63A7\u5834\u30FB\u64CA\u9000": "Short-range control \xB7 Knockback",
  "\u98DB\u884C\u30FB\u885D\u92D2": "Flyers \xB7 Chargers",
  \u5FA1\u98A8\u9748\u5E61: "Spirit Wind Banner",
  "\u9663\u98A8\u63A8\u9000\u8FD1\u6575\uFF0C\u984D\u5916\u50B7\u5BB3\u98DB\u6575\uFF1B\u9996\u9818\u5514\u6703\u88AB\u63A8\u9000\u3002": "Gusts knock back nearby enemies and deal extra damage to flyers. Bosses cannot be pushed.",
  \u7834\u6D6A\u65CB\u5E61: "Wavebreaker Banner",
  "\u4E00\u53E3\u6C23\u63A8\u9000\u66F4\u591A\u6575\u4EBA\uFF0C\u7DE9\u901F\u66F4\u5F37\u3002": "Pushes back more enemies at once and slows them more.",
  \u8FF4\u5929\u98DB\u5E61: "Skyturn Banner",
  "\u70C8\u98A8\u6253\u6563\u8ECD\u9663\uFF1B\u547D\u4E2D\u96F7\u9663\u9996\u9818\u53EF\u524A\u5F31\u885D\u92D2\u3002": "Scatters formations and can blunt a storm boss rush.",
  \u93AE\u9B42\u7B26\u53F0: "Spirit Seal",
  "\u9A45\u6563\u30FB\u63ED\u96B1": "Dispels \xB7 Reveals",
  "\u6F5B\u884C\u30FB\u6230\u9F13": "Burrowers \xB7 Drummers",
  \u93AE\u9B42\u77F3\u53F0: "Stone Spirit Seal",
  "\u81EA\u52D5\u512A\u5148\u6253\u6F5B\u884C\u8005\u6216\u6230\u9F13\u5175\uFF1B\u80FD\u63ED\u9732\u6575\u8ECD\u4E26\u77ED\u66AB\u5C01\u4F4F\u7279\u6B8A\u80FD\u529B\u3002": "Auto prioritizes burrowers and drummers, exposing enemies and briefly silencing special abilities.",
  \u93AE\u9B42\u6CD5\u8F2A: "Spirit Wheel",
  "\u63ED\u9732\u6642\u9593\u5EF6\u9577\uFF0C\u7834\u9664\u53EC\u7FA4\u9996\u9818\u8B77\u5492\u3002": "Reveals for longer and disrupts summoning shields.",
  \u93AE\u9B42\u5929\u58C7: "Sky Seal Shrine",
  "\u9060\u7A0B\u9A45\u6563\uFF0C\u514B\u5236\u6F5B\u884C\u3001\u91AB\u7642\u3001\u6230\u9F13\u540C\u53EC\u7FA4\u9996\u9818\u3002": "Long-range dispel counters burrowers, healers, drummers and summoners.",
  \u7A7F\u96F2\u7BAD\u6A13: "Arrow Tower",
  "\u901F\u5C04\u55AE\u9AD4 \u2022 \u514B\u5236\u65A5\u5019": "Rapid fire \xB7 Anti-scout",
  "\u524B\u65A5\u5019\uFF0F\u7834\u76FE\u5F8C\u96C6\u706B": "Scouts \xB7 Exposed shield guards",
  "\u9AD8\u5C04\u901F\u55AE\u9AD4\u5F29\u7BAD\uFF0C\u5C0D\u75BE\u884C\u65A5\u5019\u9020\u6210\u984D\u5916 35% \u50B7\u5BB3\uFF1B\u9996\u6CE2\u958B\u5C40\u9996\u9078\u3002": "Rapid crossbow bolts deal 35% extra damage to scouts. A reliable first tower.",
  \u96D9\u5F26\u9023\u5F29: "Twin Crossbow",
  "\u9285\u88FD\u96D9\u5F13\u5C04\u901F\u63D0\u5347\uFF0C\u5C04\u7A0B\u64F4\u5927\u4E26\u52A0\u639B\u6696\u71C8\u3002": "Twin bronze bows fire faster and farther beneath a warm lantern.",
  \u9F8D\u541F\u91CD\u5F29: "Dragonbolt Tower",
  "\u6731\u91D1\u91CD\u6A13\u9748\u7BAD\uFF0C\u7834\u7532\u4F7F\u76EE\u6A19\u53D7\u64CA\u50B7\u5BB3 +15%\uFF08\u4E0D\u758A\u52A0\uFF09\u3002": "Heavy enchanted bolts apply 15% vulnerability. Does not stack.",
  \u971C\u71C8\u5854: "Frost Lantern",
  "\u7BC4\u570D\u7DE9\u901F \u2022 \u63A7\u5834\u8F14\u52A9": "Area slow \xB7 Support",
  "\u524B\u9727\u7FBD\u7378\u885D\u523A\uFF0F\u7FA4\u602A\u7DE9\u901F": "Mist Beast charges \xB7 Crowds",
  "\u91CB\u653E\u5BD2\u971C\u8108\u885D\uFF0C\u6E1B\u901F\u7BC4\u570D\u5167\u6575\u8ECD 38% \u5229\u65BC\u96C6\u706B\u3002": "Emits frost pulses that slow nearby enemies by 38%.",
  \u5BD2\u74B0\u51B0\u71C8: "Ice Ring Lantern",
  "\u61F8\u6D6E\u51B0\u74B0\u64F4\u5F35\u51CD\u57DF\uFF0C\u6E1B\u901F\u5F37\u5316\u81F3 48%\u3002": "A floating ice ring expands the area and slows enemies by 48%.",
  \u96EA\u84EE\u7384\u5854: "Snow Lotus Spire",
  "\u96D9\u74B0\u971C\u84EE\u91CD\u7DE9 56%\uFF0C\u4E26\u4F7F\u53D7\u51CD\u6575\u8ECD\u627F\u53D7\u50B7\u5BB3 +25%\u3002": "Twin frost rings slow by 56% and make chilled enemies take 25% extra damage.",
  \u843D\u96F7\u53F0: "Storm Altar",
  "\u9023\u9396\u96F7\u64CA \u2022 \u514B\u5236\u7FA4\u602A": "Chain lightning \xB7 Crowd damage",
  "\u524B\u5BD2\u971C\u7FA4\u87F2\uFF0F\u7384\u9435\u76FE\u885B": "Frost Swarm \xB7 Shield Guards",
  "\u559A\u8D77\u6700\u591A 3 \u6B21\u9023\u9396\u96F7\u5F27\uFF0C\u64C5\u9577\u6E05\u527F\u87F2\u7FA4\u8207\u76FE\u885B\u3002": "Chain lightning jumps up to three times. Effective against swarms and shield guards.",
  \u4E09\u67F1\u5F15\u96F7: "Triple Lightning Spire",
  "\u4E09\u67F1\u9285\u89D2\u589E\u5E45\u96F7\u58D3\uFF0C\u5F48\u5C04\u81F3 4 \u500B\u76EE\u6A19\u4E26\u63D0\u5347\u50B7\u5BB3\u3002": "Three bronze prongs strengthen the lightning, which jumps to four targets.",
  \u4E5D\u9704\u5929\u96F7\u53F0: "Celestial Storm Altar",
  "\u56DB\u9F8D\u91D1\u67F1\u5288\u843D 6 \u9023\u5929\u96F7\uFF0C\u4E26\u9644\u5E36\u77ED\u66AB\u9EBB\u75FA\u5B9A\u8EAB\u3002": "Six-hit chain lightning briefly stuns its targets.",
  \u65CB\u5203\u6A5F\u95DC: "Blade Wheel",
  "\u77ED\u8DDD\u7834\u7532\u8F14\u52A9 \u2022 \u524B\u76FE\u885B\uFF0F\u91CD\u7532": "Close-range armor break",
  "\u7834\u7532\u8F14\u52A9 \u2022 \u524B\u93E1\u76FE\u885B\uFF0F\u76FE\u885B": "Mirror Guards \xB7 Shield Guards",
  "\u77ED\u8DDD\u7834\u7532\u8F14\u52A9\u5854\uFF0C\u65BD\u52A0\u300C\u7834\u7532\u300D+25% \u6613\u50B7\u4E26\u74E6\u89E3\u76FE\u885B\u6E1B\u50B7\uFF1B\u9700\u642D\u914D\u7BAD\u6A13\u6216\u843D\u96F7\u6536\u5272\uFF08\u55AE\u9760\u65CB\u5203\u8207\u9CF4\u9418\u96E3\u64CB\u9996\u6CE2\u65A5\u5019\uFF09\u3002": "Applies 25% vulnerability and disrupts shield armor. Pair with arrows or lightning; it cannot hold the first scout wave with bells alone.",
  \u96D9\u8F2A\u7D5E\u5203: "Twin Blade Wheel",
  "\u96D9\u5C64\u9006\u8F49\u6708\u5203\u64F4\u5927\u65AC\u8DDD\u81F3 3.5\uFF0C\u7834\u7532\u6613\u50B7\u5F37\u5316\u81F3 +30%\uFF08\u5237\u65B0\u4E0D\u758A\u52A0\uFF09\u3002": "Counter-rotating blades reach 3.5 range and apply 30% vulnerability. Refreshes instead of stacking.",
  \u7834\u7532\u5929\u6A5F\u8F2A: "Armorbreaker Wheel",
  "\u56DB\u5203\u96D9\u8F2A\u9AD8\u983B\u7D5E\u6BBA\uFF0C\u7834\u7532\u6613\u50B7\u63D0\u5347\u81F3 +38%\uFF0C\u91CD\u5275\u91CD\u7532\u8207\u93E1\u76FE\uFF08\u4E0D\u758A\u52A0\uFF09\u3002": "Four blades apply 38% vulnerability to heavily armored guards. Does not stack.",
  \u9CF4\u9418\u81FA: "Bell Shrine",
  "\u5B9A\u6642\u9F13\u821E \u2022 \u9130\u5854\u63D0\u901F +15%": "Periodic buff \xB7 +15% attack speed",
  "\u8F14\u52A9\u9130\u5854 +15% \u653B\u901F\uFF08\u4E0D\u758A\u52A0\uFF09": "Nearby towers attack 15% faster \xB7 No stacking",
  "\u6BCF 5.0s \u9CF4\u97FF\u9285\u9418\uFF0C\u4F7F 4.4 \u7BC4\u570D\u5167\u653B\u64CA\u5854\u653B\u901F +15% \u6301\u7E8C 3.2s\uFF08\u4E0D\u758A\u52A0\uFF0C\u9700\u5148\u6709\u4E3B\u8F38\u51FA\u5854\u518D\u914D\u5408\u5EFA\u9020\uFF09\u3002": "Grants +15% attack speed for 3.2s within 4.4 range. Rings every 5.0s. Does not stack.",
  \u91D1\u9298\u9418\u6A13: "Gilded Bell Tower",
  "\u91CD\u7C37\u9418\u6A13\u64F4\u5927\u9F13\u821E\u7BC4\u570D\u81F3 5.2\uFF0C\u6BCF 4.6s \u9CF4\u9418\u63D0\u4F9B 3.8s +15% \u653B\u901F\uFF08\u4E0D\u758A\u52A0\uFF09\u3002": "Buffs towers within 5.2 range for 3.8s. Rings every 4.6s. Does not stack.",
  \u9707\u9704\u5DE8\u9418\u81FA: "Heaven Bell",
  "\u5B8F\u9418\u8986\u84CB\u5EE3\u57DF 6.0\uFF0C\u6BCF 4.2s \u9CF4\u9418\u6301\u7E8C 4.1s\uFF08\u8FD1\u5E38\u99D0 +15% \u653B\u901F\uFF0C\u4E0D\u758A\u52A0\uFF09\u3002": "Buffs towers within 6.0 range for 4.1s. Rings every 4.2s. Does not stack.",
  \u71FC\u7532\u5148\u92D2: "Ember Vanguard",
  "\u91CD\u7532\u885D\u92D2 \xB7 \u5F31\u9EDE\uFF1A\u66DC\u967D\u93E1": "Armored charge \xB7 Counter: Sun Mirror",
  "\u524D\u6BB5\u9010\u6B65\u52A0\u901F\uFF1B\u91CD\u7532\u53EF\u64CB\u7BAD\u540C\u65AC\u64CA\uFF0C\u66DC\u967D\u5149\u675F\u6216\u65CB\u5203\u7834\u7532\u53EF\u4EE5\u5C0D\u4ED8\u3002": "Accelerates on the first stretch. Heavy armor resists arrows and blades; use a Sun Mirror or break its armor.",
  \u947D\u5730\u5F71\u730A: "Shadow Burrower",
  "\u9593\u6B47\u6F5B\u884C \xB7 \u5F31\u9EDE\uFF1A\u93AE\u9B42\u7B26\u53F0": "Periodic burrowing \xB7 Counter: Spirit Seal",
  "\u6D88\u5931\u55BA\u6CE5\u9762\u4E4B\u4E0B\uFF0C\u5927\u90E8\u5206\u5854\u66AB\u6642\u7121\u6CD5\u9396\u5B9A\uFF1B\u7B26\u53F0\u53EF\u76F4\u63A5\u63ED\u9732\uFF0C\u7832\u64CA\u8207\u6BD2\u6C23\u53EF\u6CE2\u53CA\u3002": "Most towers lose their target when it burrows. Spirit Seals reveal it; shell blasts and poison still catch it.",
  \u56DE\u751F\u85E5\u5E2B: "Revival Medic",
  "\u8FD1\u8DDD\u6CBB\u7642 \xB7 \u5F31\u9EDE\uFF1A\u9752\u7634\u7F48": "Nearby healing \xB7 Counter: Venom Jar",
  "\u5B9A\u671F\u6CBB\u7642\u9644\u8FD1\u53D7\u50B7\u540C\u4F34\uFF1B\u9752\u7634\u6E1B\u5C11\u7372\u5F97\u5605\u6CBB\u7642\uFF0C\u93AE\u9B42\u53EF\u4EE4\u85E5\u5E2B\u66AB\u505C\u65BD\u6CD5\u3002": "Heals nearby allies. Poison reduces incoming healing and Spirit Seals interrupt its ability.",
  \u98DB\u7FCE\u7FFC\u6C11: "Feather Glider",
  "\u4F4E\u7A7A\u6ED1\u7FD4 \xB7 \u5F31\u9EDE\uFF1A\u5FA1\u98A8\u5E61\uFF0F\u66DC\u967D\u93E1": "Low flight \xB7 Counter: Wind Banner or Sun Mirror",
  "\u98DB\u904E\u5730\u9762\u7832\u706B\u540C\u5200\u9663\uFF0C\u4F7F\u7528\u5FA1\u98A8\u5E61\u64CA\u9000\uFF0C\u6216\u8005\u805A\u5149\u540C\u843D\u96F7\u64CA\u843D\u3002": "Flies over ground attacks. Knock it back with wind or bring it down with focused light and lightning.",
  \u88C2\u6676\u7532\u87F2: "Shard Beetle",
  "\u5012\u4E0B\u5206\u88C2 \xB7 \u5F31\u9EDE\uFF1A\u9707\u5C71\u7832": "Splits on defeat \xB7 Counter: Siege Mortar",
  "\u88AB\u64CA\u7834\u5F8C\u5206\u6210\u5169\u96BB\u5C0F\u578B\u7FA4\u87F2\uFF0C\u7BC4\u570D\u653B\u64CA\u53EF\u4E00\u6B21\u6E05\u8D70\uFF1B\u5DF2\u5C01\u5492\u5C31\u5514\u6703\u5206\u88C2\u3002": "Splits into two small beetles when defeated. Splash damage clears them; silencing prevents the split.",
  \u8E0F\u9663\u9F13\u624B: "War Drummer",
  "\u8ECD\u9F13\u52A0\u901F \xB7 \u5F31\u9EDE\uFF1A\u93AE\u9B42\u7B26\u53F0": "Speed aura \xB7 Counter: Spirit Seal",
  "\u9644\u8FD1\u6575\u8ECD\u7372\u5F97\u52A0\u901F\uFF0C\u96E2\u958B\u7BC4\u570D\u6548\u679C\u6D88\u5931\u3002\u7B26\u53F0\u6703\u5C01\u4F4F\u9F13\u624B\u80FD\u529B\u3002": "Speeds up nearby allies. Spirit Seals suppress the drum.",
  \u75BE\u5F71\u65A5\u5019: "Swift Scout",
  "\u9AD8\u901F\u8F15\u7532 \u2022 \u5F31\u9EDE\uFF1A\u7A7F\u96F2\u7BAD\u6A13": "Fast, light armor \xB7 Counter: Arrow Tower",
  "\u79FB\u52D5\u8FC5\u901F\u3001\u8840\u91CF\u504F\u4F4E\uFF0C\u53D7\u7A7F\u96F2\u7BAD\u6A13\u984D\u5916 35% \u50B7\u5BB3\uFF1B\u9996\u6CE2\u5207\u8A18\u5148\u9020\u7BAD\u6A13\u61C9\u5C0D\u3002": "Moves quickly with low health. Takes 35% extra damage from Arrow Towers.",
  \u7384\u9435\u76FE\u885B: "Iron Shield Guard",
  "\u91CD\u7532\u76FE\u5175 \u2022 \u5F31\u9EDE\uFF1A\u65CB\u5203\u7834\u7532\uFF0F\u843D\u96F7": "Heavy armor \xB7 Counter: blades or lightning",
  "\u539A\u91CD\u93A7\u7532\u6E1B\u514D\u7BAD\u77E2\u50B7\u5BB3\uFF0C\u5B9C\u7528\u843D\u96F7\u53F0\u6216\u65CB\u5203\u6A5F\u95DC\u7834\u7532\u3002": "Heavy armor reduces arrow damage. Use a Storm Altar or a Blade Wheel to break it.",
  \u93E1\u76FE\u885B: "Mirror Guard",
  "\u6301\u93E1\u6297\u7BAD \u2022 \u5F31\u9EDE\uFF1A\u65CB\u5203\u7834\u7532\uFF0F\u5782\u76FE\u7834\u7DBB": "Reflective shield \xB7 Counter: blades or exposed opening",
  "\u8209\u76FE\u6642\u5927\u5E45\u62B5\u79A6\u6B63\u9762\u7BAD\u77E2\u8207\u96F7\u5F27\uFF0C\u4F46\u6703\u9031\u671F\u6027\u5782\u76FE\u63DB\u6C23\u9732\u51FA\u7834\u7DBB\uFF1B\u6216\u4EE5\u65CB\u5203\u6A5F\u95DC\u76F4\u63A5\u65BD\u52A0\u300C\u7834\u7532\u300D\u74E6\u89E3\u8B77\u76FE\u3002": "Its raised shield resists arrows and lightning. Wait for it to lower or strip the armor with a Blade Wheel.",
  \u5BD2\u971C\u7FA4\u87F2: "Frost Swarm",
  "\u5BC6\u96C6\u87F2\u7FA4 \u2022 \u5F31\u9EDE\uFF1A\u843D\u96F7\uFF0F\u971C\u71C8\uFF0F\u65CB\u5203": "Crowd \xB7 Counter: lightning, frost, or blades",
  "\u6210\u7FA4\u7D50\u968A\u6E67\u5165\uFF0C\u55AE\u9AD4\u8840\u8584\uFF0C\u61FC\u6015\u9023\u9396\u96F7\u64CA\u8207\u7BC4\u570D\u65AC\u64CA\u3002": "Weak individually, dangerous in groups. Chain lightning and area attacks clear them.",
  \u9727\u7FBD\u7378: "Mist Beast",
  "\u904E\u5F4E\u7A81\u9032 \u2022 \u5F31\u9EDE\uFF1A\u971C\u71C8\u7DE9\u901F\uFF0F\u96C6\u706B": "Charges after turns \xB7 Counter: frost and focused damage",
  "\u56DB\u8DB3\u96EA\u7378\uFF0C\u904E\u5F4E\u5F8C\u6703\u77ED\u66AB\u4F0F\u8EAB\u84C4\u529B\u4E26\u52A0\u901F\u885D\u523A\uFF1B\u53EF\u6B63\u5E38\u88AB\u5730\u9762\u5854\u9396\u5B9A\u8207\u971C\u71C8\u5854\u7DE9\u901F\u3002": "Pauses briefly at bends, then sprints. Ground towers can target it and frost slows it.",
  "\u9996\u9818\u5DE8\u7378 \u2022 \u7D50\u76FE\u6E1B\u50B7\u5F8C\u9032\u5165\u7834\u9632\u6613\u50B7": "Boss \xB7 Shield, then exposed core",
  "\u84C4\u529B\u7D50\u76FE\u671F\u9593\u6E1B\u50B7\u4E26\u7DE9\u901F\u9130\u8FD1\u9632\u79A6\u5854\uFF0C\u8B77\u76FE\u7D50\u675F\u5F8C\u9032\u5165\u6838\u5FC3\u7834\u9632\u6613\u50B7\u671F\uFF0C\u52D9\u5FC5\u6293\u7DCA\u96C6\u706B\uFF08\u7D05\u6885\u53E4\u95DC\u7531\u7D05\u7FBD\u93AE\u95DC\u8005\u93AE\u5B88\uFF09\u3002": "Its shield reduces incoming damage and slows nearby towers. Focus the vulnerable core after the shield ends. Red Plum Pass has its own Redfeather Warden.",
  \u7AF9\u5F91: "Bamboo trail",
  \u5357\u7926\u9053: "South mine",
  \u5317\u7210\u68E7: "North forge",
  \u5357\u96F2\u68E7: "South sky walk",
  \u5317\u77F3\u6A4B: "North stone bridge",
  \u5317\u8606\u7058: "North reed bank",
  \u5357\u6728\u78BC\u982D: "South dock",
  \u5357\u69E8\u5ECA: "South gallery",
  \u5317\u51B7\u71C8\u9580: "North crypt gate",
  \u5317\u5E02\u8857: "North market",
  \u5357\u5BAE\u574A: "South ward",
  \u5317\u96F7\u9698: "North thunder pass",
  \u5357\u96F2\u88C2: "South cloud rift",
  \u96EA\u5C71\u4E3B\u9053: "Mountain road",
  \u5317\u6A4B\u4F86\u8972: "North bridge",
  \u5357\u6A4B\u4F86\u8972: "South bridge",
  \u5357\u5317\u96D9\u6A4B: "Both bridges",
  \u5357\u5317\u8F2A\u653B: "Alternating lanes",
  \u96D9\u6A4B\u7E3D\u653B: "Twin bridge assault",
  \u6771\u968E\u6B63\u9053: "East stair",
  \u897F\u5CFD\u5947\u8972\u555F\u52D5: "West ravine opens",
  \u6771\u968E\u727D\u5236: "East diversion",
  \u6771\u968E\u91CD\u88DD: "East heavy armor",
  \u897F\u5CFD\u7A81\u8972: "West ravine ambush",
  "\u6771\u968E\uFF0B\u897F\u5CFD\u5F37\u653B": "East and west assault",
  \u93AE\u95DC\u9996\u9818: "Gate boss",
  \u897F\u5CFD\u5305\u6284: "West flank",
  \u5C71\u57CE: "Mountain fort",
  \u51B0\u6E56: "Frozen lake",
  \u96D9\u8DEF\u95DC\u9698: "Twin lanes",
  \u7AF9\u8C37: "Bamboo valley",
  \u7194\u7210\u5CFD\u9053: "Forge ravine",
  \u6D6E\u5D16\u9053\u89C0: "Cliff monastery",
  \u5730\u5E95\u53E4\u9675: "Underground tomb",
  \u7687\u57CE\u8857\u5DF7: "Imperial streets",
  \u5929\u53F0\u7D55\u58C1: "High cliffs",
  \u9435\u9663\u884C\u8ECD: "Iron march",
  "\u9435\u9707\u9810\u8B66 \xB7 \u65CB\u5203\u7834\u7532\u53EF\u963B\u622A": "Shockwave warning \xB7 Break armor",
  "\u9435\u9663\u8B77\u7532 \xB7 \u7528\u66DC\u967D\uFF0F\u7834\u7532": "Iron armor \xB7 Use Sun Mirrors or armor break",
  "\u9435\u7532\u7834\u88C2 \xB7 \u6613\u50B7 +68%": "Armor broken \xB7 +68% damage taken",
  \u53EC\u9B42\u884C\u8ECD: "Summoner march",
  "\u62DB\u9B42\u9810\u8B66 \xB7 \u7528\u93AE\u9B42\u5C01\u5492": "Summon warning \xB7 Use Spirit Seals",
  "\u53EC\u7FA4\u8B77\u5492 \xB7 \u93AE\u9B42\u53EF\u7A7F\u900F": "Summon shield \xB7 Use Spirit Seals",
  "\u6CD5\u9663\u4E2D\u65B7 \xB7 \u6613\u50B7 +68%": "Ritual interrupted \xB7 +68% damage taken",
  \u98A8\u96F7\u884C\u8ECD: "Storm march",
  "\u5954\u96F7\u9810\u8B66 \xB7 \u7528\u5FA1\u98A8\u524A\u5F31": "Charge warning \xB7 Use Wind Banners",
  "\u98A8\u96F7\u5C4F\u969C \xB7 \u5FA1\u98A8\u6291\u5236\u885D\u92D2": "Storm barrier \xB7 Use Wind Banners",
  "\u96F7\u9663\u5D29\u89E3 \xB7 \u6613\u50B7 +68%": "Storm broken \xB7 +68% damage taken",
  \u5BD2\u971C\u884C\u8ECD: "Frost march",
  "\u84C4\u529B\u7D50\u76FE\u9810\u8B66\uFF01": "Shield charging!",
  "\u5BD2\u971C\u8B77\u76FE\uFF08\u6E1B\u50B7\uFF09": "Frost shield \xB7 Reduced damage",
  "\u6838\u5FC3\u7834\u9632\uFF08\u6613\u50B7 +50%\uFF09": "Core exposed \xB7 +50% damage taken",
  "\u8B77\u7532 \xB7 \u66DC\u967D\uFF0F\u65CB\u5203": "Armor \xB7 Sun Mirror or Blade Wheel",
  "\u53EC\u7FA4 \xB7 \u93AE\u9B42\uFF0F\u7BC4\u570D\u653B\u64CA": "Summons \xB7 Spirit Seal or splash damage",
  "\u885D\u92D2 \xB7 \u5FA1\u98A8\uFF0F\u93AE\u9B42": "Charge \xB7 Wind Banner or Spirit Seal",
  "\u7D50\u76FE \xB7 \u7834\u9632\u5F8C\u96C6\u706B": "Shield \xB7 Focus fire when the core opens"
};

// src/locale.ts
var key = "lantern_bastion_language";
var language = "zh-Hant";
var listeners = /* @__PURE__ */ new Set();
var original = /* @__PURE__ */ new WeakMap();
function tr(chinese, translated) {
  return language === "en" ? translated : chinese;
}
function localize(value) {
  return language === "en" ? content_en_default[value] ?? value : value;
}
function onLocaleChange(fn) {
  listeners.add(fn);
}
function applyLanguage() {
  document.documentElement.lang = language;
  document.title = tr("\u98A8\u96EA\u71C8\u57CE \xB7 Lantern Bastion", "Lantern Bastion");
  for (const node of document.querySelectorAll("[data-en]")) {
    if (!original.has(node)) original.set(node, node.textContent ?? "");
    node.textContent = tr(original.get(node), node.dataset.en);
  }
  for (const node of document.querySelectorAll("[data-en-aria]")) {
    const initial = node.dataset.zhAria ?? node.getAttribute("aria-label") ?? "";
    node.dataset.zhAria = initial;
    node.setAttribute("aria-label", tr(initial, node.dataset.enAria));
  }
  for (const button of document.querySelectorAll("[data-language-toggle]")) {
    button.textContent = tr("English", "\u7E41\u9AD4\u4E2D\u6587");
    button.lang = tr("en", "zh-Hant");
    button.setAttribute("aria-label", tr("Switch to English", "\u5207\u63DB\u81F3\u7E41\u9AD4\u4E2D\u6587"));
  }
  for (const callback of listeners) callback();
}
function initLocale() {
  const configured = document.documentElement.dataset.defaultLang === "en" ? "en" : "zh-Hant";
  let selected = null;
  try {
    selected = localStorage.getItem(key);
  } catch {
  }
  language = selected === "en" || selected === "zh-Hant" ? selected : configured;
  for (const button of document.querySelectorAll("[data-language-toggle]")) {
    button.addEventListener("click", () => {
      language = language === "en" ? "zh-Hant" : "en";
      try {
        localStorage.setItem(key, language);
      } catch {
      }
      applyLanguage();
    });
  }
  applyLanguage();
}

// src/main.ts
import * as THREE10 from "three";

// src/assets.ts
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkeleton } from "three/addons/utils/SkeletonUtils.js";
var MODEL_PATHS = {
  spawn_gate: "assets/models/spawn_gate.glb",
  lantern_gate: "assets/models/lantern_gate.glb",
  plum_tree: "assets/models/plum_tree.glb",
  ice_crystal: "assets/models/ice_crystal.glb",
  stone_lantern: "assets/models/stone_lantern.glb",
  lake_pavilion: "assets/models/lake_pavilion.glb",
  lake_spawn_gate: "assets/models/lake_spawn_gate.glb",
  lake_core_gate: "assets/models/lake_core_gate.glb",
  lake_lantern_post: "assets/models/lake_lantern_post.glb",
  jade_ice_shelf: "assets/models/jade_ice_shelf.glb",
  lake_pier_socket: "assets/models/lake_pier_socket.glb",
  pass_cinnabar_gate: "assets/models/pass_cinnabar_gate.glb",
  pass_spawn_arch: "assets/models/pass_spawn_arch.glb",
  pass_plum_spray: "assets/models/pass_plum_spray.glb",
  pass_lantern_post: "assets/models/pass_lantern_post.glb",
  pass_pier_socket: "assets/models/pass_pier_socket.glb",
  tower_arrow_1: "assets/models/tower_arrow_1.glb",
  tower_arrow_2: "assets/models/tower_arrow_2.glb",
  tower_arrow_3: "assets/models/tower_arrow_3.glb",
  tower_frost_1: "assets/models/tower_frost_1.glb",
  tower_frost_2: "assets/models/tower_frost_2.glb",
  tower_frost_3: "assets/models/tower_frost_3.glb",
  tower_thunder_1: "assets/models/tower_thunder_1.glb",
  tower_thunder_2: "assets/models/tower_thunder_2.glb",
  tower_thunder_3: "assets/models/tower_thunder_3.glb",
  tower_blade_1: "assets/models/tower_blade_1.glb",
  tower_blade_2: "assets/models/tower_blade_2.glb",
  tower_blade_3: "assets/models/tower_blade_3.glb",
  tower_bell_1: "assets/models/tower_bell_1.glb",
  tower_bell_2: "assets/models/tower_bell_2.glb",
  tower_bell_3: "assets/models/tower_bell_3.glb",
  enemy_scout: "assets/models/enemy_scout.glb",
  enemy_shield: "assets/models/enemy_shield.glb",
  enemy_mirror_shield: "assets/models/enemy_mirror_shield.glb",
  enemy_swarm: "assets/models/enemy_swarm.glb",
  enemy_mist_beast: "assets/models/enemy_mist_beast.glb",
  enemy_boss: "assets/models/enemy_boss.glb",
  enemy_gate_warden: "assets/models/enemy_gate_warden.glb"
};
function configureTex(tex, repeatX, repeatY, isColor) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}
async function loadTextureBundle(loader, stem, rx, ry) {
  const [map, normalMap, roughnessMap] = await Promise.all([
    loader.loadAsync(`assets/textures/${stem}.png`),
    loader.loadAsync(`assets/textures/${stem}_normal.png`),
    loader.loadAsync(`assets/textures/${stem}_roughness.png`)
  ]);
  return {
    map: configureTex(map, rx, ry, true),
    normalMap: configureTex(normalMap, rx, ry, false),
    roughnessMap: configureTex(roughnessMap, rx, ry, false)
  };
}
function normalizeGroundedModel(root, deckObjectName) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (Number.isFinite(box.min.y)) {
    const cx = (box.min.x + box.max.x) * 0.5;
    const cz = (box.min.z + box.max.z) * 0.5;
    let anchorY = box.min.y;
    if (deckObjectName) {
      const deckObj = root.getObjectByName(deckObjectName);
      if (deckObj) {
        const deckBox = new THREE.Box3().setFromObject(deckObj);
        if (Number.isFinite(deckBox.max.y)) {
          anchorY = deckBox.max.y;
        }
      }
    }
    for (const child of root.children) {
      child.position.x -= cx;
      child.position.z -= cz;
      child.position.y -= anchorY;
    }
  }
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial && m.name.startsWith("MistFeatherMantle")) {
          m.transparent = true;
          m.opacity = 0.68;
          m.depthWrite = false;
          m.side = THREE.DoubleSide;
          obj.castShadow = false;
          m.needsUpdate = true;
        }
      }
    }
  });
  return root;
}
var LAKE_GLB_KEYS = /* @__PURE__ */ new Set([
  "lake_pavilion",
  "lake_spawn_gate",
  "lake_core_gate",
  "lake_lantern_post",
  "jade_ice_shelf",
  "lake_pier_socket"
]);
var PASS_GLB_KEYS = /* @__PURE__ */ new Set([
  "pass_cinnabar_gate",
  "pass_spawn_arch",
  "pass_plum_spray",
  "pass_lantern_post",
  "pass_pier_socket",
  "enemy_gate_warden"
]);
var DECK_ANCHOR_NAMES = {
  lake_pavilion: "PavilionDeck",
  lake_pier_socket: "PierStoneCap",
  pass_pier_socket: "SocketCap"
};
function applyLakePbrTextures(root, darkTimberTex, jadeIceTex) {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      if (mat.name.startsWith("DarkTimber")) {
        mat.map = darkTimberTex.map;
        mat.normalMap = darkTimberTex.normalMap;
        mat.normalScale.set(0.85, 0.85);
        mat.roughnessMap = darkTimberTex.roughnessMap;
        mat.color.setHex(13358561);
        mat.roughness = 0.78;
        mat.needsUpdate = true;
      } else if (mat.name.startsWith("JadeIce")) {
        mat.map = jadeIceTex.map;
        mat.normalMap = jadeIceTex.normalMap;
        mat.normalScale.set(0.95, 0.95);
        mat.roughnessMap = jadeIceTex.roughnessMap;
        mat.color.setHex(12314856);
        mat.roughness = 0.34;
        mat.metalness = 0.08;
        mat.needsUpdate = true;
      }
    }
  });
}
function applyPassPbrTextures(root, passGraniteTex, cinnabarLacquerTex, charcoalTileTex, darkTimberTex) {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      if (mat.name.startsWith("PassGranite")) {
        mat.map = passGraniteTex.map;
        mat.normalMap = passGraniteTex.normalMap;
        mat.normalScale.set(0.95, 0.95);
        mat.roughnessMap = passGraniteTex.roughnessMap;
        mat.color.setHex(13819110);
        mat.roughness = 0.84;
        mat.metalness = 0.04;
        mat.needsUpdate = true;
      } else if (mat.name.startsWith("CinnabarLacquer")) {
        mat.map = cinnabarLacquerTex.map;
        mat.normalMap = cinnabarLacquerTex.normalMap;
        mat.normalScale.set(0.75, 0.75);
        mat.roughnessMap = cinnabarLacquerTex.roughnessMap;
        mat.color.setHex(16777215);
        mat.roughness = 0.44;
        mat.metalness = 0.06;
        mat.needsUpdate = true;
      } else if (mat.name.startsWith("CharcoalTile")) {
        mat.map = charcoalTileTex.map;
        mat.normalMap = charcoalTileTex.normalMap;
        mat.normalScale.set(1.05, 1.05);
        mat.roughnessMap = charcoalTileTex.roughnessMap;
        mat.color.setHex(14213352);
        mat.roughness = 0.68;
        mat.metalness = 0.08;
        mat.needsUpdate = true;
      } else if (mat.name.startsWith("DarkTimber")) {
        mat.map = darkTimberTex.map;
        mat.normalMap = darkTimberTex.normalMap;
        mat.normalScale.set(0.85, 0.85);
        mat.roughnessMap = darkTimberTex.roughnessMap;
        mat.color.setHex(12107980);
        mat.roughness = 0.76;
        mat.needsUpdate = true;
      } else if (mat.name.startsWith("SnowShoulder")) {
        mat.color.setHex(14673906);
        mat.roughness = 0.88;
        mat.metalness = 0.01;
        mat.needsUpdate = true;
      }
    }
  });
}
async function loadAllAssets() {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();
  const [
    snowTex,
    roadTex,
    cliffTex,
    darkTimberTex,
    jadeIceTex,
    passGraniteTex,
    cinnabarLacquerTex,
    charcoalTileTex,
    waterNormalRaw,
    mistPuffRaw
  ] = await Promise.all([
    loadTextureBundle(texLoader, "snow_ground", 6, 5),
    loadTextureBundle(texLoader, "stone_road", 1, 1),
    loadTextureBundle(texLoader, "cliff_ice", 3, 2),
    loadTextureBundle(texLoader, "dark_timber", 1, 1),
    loadTextureBundle(texLoader, "jade_ice", 2, 2),
    loadTextureBundle(texLoader, "pass_granite", 1, 1),
    loadTextureBundle(texLoader, "cinnabar_lacquer", 1, 1),
    loadTextureBundle(texLoader, "charcoal_tile", 1, 1),
    texLoader.loadAsync("assets/textures/lake_water_normal.png"),
    texLoader.loadAsync("assets/textures/mist_puff.png")
  ]);
  const waterNormalTex = configureTex(waterNormalRaw, 7, 6, false);
  const mistPuffTex = mistPuffRaw;
  mistPuffTex.colorSpace = THREE.SRGBColorSpace;
  mistPuffTex.needsUpdate = true;
  const modelEntries = await Promise.all(
    Object.entries(MODEL_PATHS).map(async ([key2, path]) => {
      try {
        const gltf = await gltfLoader.loadAsync(path);
        const group = new THREE.Group();
        group.add(gltf.scene);
        normalizeGroundedModel(group, DECK_ANCHOR_NAMES[key2]);
        if (LAKE_GLB_KEYS.has(key2)) {
          applyLakePbrTextures(group, darkTimberTex, jadeIceTex);
        } else if (PASS_GLB_KEYS.has(key2)) {
          applyPassPbrTextures(group, passGraniteTex, cinnabarLacquerTex, charcoalTileTex, darkTimberTex);
        }
        return [key2, group];
      } catch {
        const fallback = new THREE.Group();
        const mesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.6, 1.4, 6),
          new THREE.MeshStandardMaterial({ color: 6583435, roughness: 0.7 })
        );
        mesh.position.y = 0.7;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        fallback.add(mesh);
        return [key2, fallback];
      }
    })
  );
  const models = new Map(modelEntries);
  return {
    models,
    snowTex,
    roadTex,
    cliffTex,
    darkTimberTex,
    jadeIceTex,
    passGraniteTex,
    cinnabarLacquerTex,
    charcoalTileTex,
    waterNormalTex,
    mistPuffTex
  };
}
function instantiateModel(assets, key2, scale = 1) {
  const template = assets.models.get(key2);
  if (!template) return new THREE.Group();
  const cloned = cloneSkeleton(template);
  cloned.scale.setScalar(scale);
  return cloned;
}

// src/audio.ts
var import_howler = __toESM(require_howler());
var SFX_FILES = {
  arrow: { src: "assets/audio/sfx_arrow.wav", vol: 0.34, minGapMs: 70 },
  frost: { src: "assets/audio/sfx_frost.wav", vol: 0.36, minGapMs: 140 },
  thunder: { src: "assets/audio/sfx_thunder.wav", vol: 0.4, minGapMs: 120 },
  blade: { src: "assets/audio/sfx_blade.wav", vol: 0.34, minGapMs: 110 },
  bell: { src: "assets/audio/sfx_bell.wav", vol: 0.42, minGapMs: 320 },
  sprint: { src: "assets/audio/sfx_sprint.wav", vol: 0.32, minGapMs: 220 },
  hit: { src: "assets/audio/sfx_hit.wav", vol: 0.24, minGapMs: 65 },
  defeat: { src: "assets/audio/sfx_defeat.wav", vol: 0.35, minGapMs: 65 },
  build: { src: "assets/audio/sfx_build.wav", vol: 0.55, minGapMs: 80 },
  sell: { src: "assets/audio/sfx_sell.wav", vol: 0.5, minGapMs: 80 },
  wave: { src: "assets/audio/sfx_wave.wav", vol: 0.58, minGapMs: 250 },
  coreHit: { src: "assets/audio/sfx_core_hit.wav", vol: 0.62, minGapMs: 180 },
  ui: { src: "assets/audio/sfx_ui.wav", vol: 0.32, minGapMs: 45 },
  victory: { src: "assets/audio/sfx_victory.wav", vol: 0.65, minGapMs: 500 },
  defeatGame: { src: "assets/audio/sfx_defeat_game.wav", vol: 0.65, minGapMs: 500 }
};
var AudioSystem = class {
  constructor() {
    __publicField(this, "unlocked", false);
    __publicField(this, "muted", false);
    __publicField(this, "bgm", null);
    __publicField(this, "sfx", /* @__PURE__ */ new Map());
    __publicField(this, "lastPlayed", /* @__PURE__ */ new Map());
    for (const [key2, cfg] of Object.entries(SFX_FILES)) {
      this.sfx.set(
        key2,
        new import_howler.Howl({
          src: [cfg.src],
          volume: cfg.vol,
          preload: false
        })
      );
    }
    this.bgm = new import_howler.Howl({
      src: ["assets/audio/bgm_winter_bastion.mp3"],
      loop: true,
      volume: 0.28,
      preload: false
    });
  }
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      for (const howl of this.sfx.values()) {
        if (howl.state() === "unloaded") howl.load();
      }
      if (this.bgm && this.bgm.state() === "unloaded") {
        this.bgm.load();
      }
      if (import_howler.Howler.ctx && import_howler.Howler.ctx.state === "suspended") {
        void import_howler.Howler.ctx.resume();
      }
      if (this.bgm && !this.bgm.playing() && !this.muted) {
        this.bgm.play();
      }
    } catch {
    }
  }
  isMuted() {
    return this.muted;
  }
  toggleMute() {
    this.muted = !this.muted;
    import_howler.Howler.mute(this.muted);
    if (!this.muted && this.unlocked && this.bgm && !this.bgm.playing()) {
      this.bgm.play();
    }
    return this.muted;
  }
  play(key2) {
    if (!this.unlocked || this.muted) return;
    const now = performance.now();
    const minGap = SFX_FILES[key2].minGapMs;
    const prev = this.lastPlayed.get(key2) ?? 0;
    if (now - prev < minGap) return;
    this.lastPlayed.set(key2, now);
    const howl = this.sfx.get(key2);
    if (howl) {
      howl.play();
    }
  }
};

// src/game.ts
import * as THREE8 from "three";

// src/waveClock.ts
var FIRST_WAVE_SECONDS = 14;
var INTERMISSION_SECONDS = 9;
var WaveClock = class {
  constructor() {
    __publicField(this, "remaining", 0);
    __publicField(this, "duration", 0);
  }
  prepare(seconds) {
    this.duration = this.remaining = seconds;
  }
  clear() {
    this.prepare(0);
  }
  advance(deltaSeconds) {
    if (this.remaining <= 0 || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return false;
    this.remaining = Math.max(0, this.remaining - deltaSeconds);
    return this.remaining === 0;
  }
};

// src/waveRoutes.ts
function getApproachPreview(waves, waveIndex) {
  const groups = waves[waveIndex]?.groups ?? [];
  const seen = new Set(waves.slice(0, waveIndex).flatMap((wave) => wave.groups.filter((group) => group.count > 0).map((group) => group.lane ?? 0)));
  const lanes2 = /* @__PURE__ */ new Map();
  for (const group of groups) {
    if (group.count < 1) continue;
    const lane = group.lane ?? 0;
    const route = lanes2.get(lane) ?? { lane, ground: false, gliders: false, firstUse: !seen.has(lane) };
    if (group.role === "glider") route.gliders = true;
    else route.ground = true;
    lanes2.set(lane, route);
  }
  return [...lanes2.values()].sort((a, b) => a.lane - b.lane);
}

// src/waveRouteVisual.ts
import * as THREE2 from "three";
function shapeGeometry(points) {
  const shape = new THREE2.Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) shape.lineTo(...point);
  shape.closePath();
  return new THREE2.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}
var GROUND = [
  [0, -0.47],
  [0.36, 0.12],
  [0.14, 0.03],
  [0, 0.28],
  [-0.14, 0.03],
  [-0.36, 0.12]
];
var WINGS = [
  [0, -0.48],
  [0.14, -0.12],
  [0.65, -0.19],
  [0.5, 0.15],
  [0.12, 0.29],
  [0, 0.13],
  [-0.12, 0.29],
  [-0.5, 0.15],
  [-0.65, -0.19],
  [-0.14, -0.12]
];
var material = (color2, opacity) => new THREE2.MeshBasicMaterial({
  color: color2,
  opacity,
  transparent: true,
  depthWrite: false,
  side: THREE2.DoubleSide,
  toneMapped: false
});
var WaveRouteVisual = class {
  constructor(scene) {
    __publicField(this, "root", new THREE2.Group());
    __publicField(this, "chevron", shapeGeometry(GROUND));
    __publicField(this, "wings", shapeGeometry(WINGS));
    __publicField(this, "shadow", material(1515566, 0.86));
    __publicField(this, "familiar", material(16767620, 0.78));
    __publicField(this, "firstTime", material(16755289, 0.97));
    __publicField(this, "air", material(14603519, 0.97));
    __publicField(this, "pipGeometry", new THREE2.CircleGeometry(0.13, 9).rotateX(-Math.PI / 2));
    __publicField(this, "pipMaterials", [material(9300223, 0.87), material(16751974, 0.89)]);
    __publicField(this, "pips", []);
    __publicField(this, "pos", new THREE2.Vector3());
    __publicField(this, "tan", new THREE2.Vector3());
    __publicField(this, "world");
    __publicField(this, "key", "");
    this.root.name = "Upcoming wave approaches";
    this.root.visible = false;
    scene.add(this.root);
  }
  show(world, key2, routes) {
    if (world !== this.world || key2 !== this.key) {
      this.world = world;
      this.key = key2;
      this.root.clear();
      this.pips.length = 0;
      for (const route of routes) {
        const length = world.getPathLength(route.lane);
        const count = route.ground ? Math.min(8, Math.max(4, Math.floor(length * 0.24))) : 0;
        const marker = (distance, flying, side) => {
          world.samplePath(Math.min(0.44, distance / Math.max(length, 1)), route.lane, this.pos, this.tan);
          const yaw = Math.atan2(this.tan.x, this.tan.z);
          const directionLength = Math.hypot(this.tan.x, this.tan.z) || 1;
          this.pos.x += this.tan.z / directionLength * side;
          this.pos.z -= this.tan.x / directionLength * side;
          this.pos.y += flying ? 0.47 : 0.17;
          const g = flying ? this.wings : this.chevron;
          const edge2 = new THREE2.Mesh(g, this.shadow);
          edge2.position.copy(this.pos);
          edge2.rotation.y = yaw;
          edge2.scale.setScalar(1.31);
          edge2.renderOrder = 6;
          const mark = new THREE2.Mesh(g, flying ? this.air : route.firstUse ? this.firstTime : this.familiar);
          mark.position.copy(this.pos);
          mark.position.y += 0.015;
          mark.rotation.y = yaw;
          mark.renderOrder = 7;
          this.root.add(edge2, mark);
        };
        for (let i = 0; i < count; i++) marker(1.1 + i * 1.46, false, 0);
        const map = key2.split(":", 1)[0];
        if (route.ground && (routes.length > 1 || map === "mirror_lake" || map === "plum_pass")) {
          for (let i = 0; i < 8; i++) {
            const pip = new THREE2.Mesh(this.pipGeometry, this.pipMaterials[route.lane]);
            pip.name = "Approach light";
            pip.renderOrder = 8;
            this.root.add(pip);
            this.pips.push({ mesh: pip, lane: route.lane, offset: (i + 0.35) / 8 });
          }
        }
        if (route.gliders) {
          for (let i = 0; i < 3; i++) marker(1.7 + i * 2.45, true, route.ground ? 0.68 : 0);
        }
      }
    }
    this.root.visible = this.root.children.length > 0;
    this.update(0, true);
  }
  update(elapsed, lowFx) {
    if (!this.root.visible || !this.world || !this.pips.length) return;
    const drift = lowFx ? 0 : elapsed * 0.145;
    for (const { mesh, lane, offset } of this.pips) {
      const phase = (drift + offset) % 1;
      this.world.samplePath(0.025 + phase * 0.66, lane, this.pos, this.tan);
      mesh.position.copy(this.pos);
      mesh.position.y += 0.185;
      mesh.scale.setScalar(Math.min(1, phase * 11, (1 - phase) * 11));
    }
  }
  hide() {
    this.root.visible = false;
  }
};

// src/endless.ts
var PATTERNS = [
  { zh: "\u65A5\u5019\u524D\u92D2", en: "Scout advance", groups: [["scout", 10, 0, 0.82], ["swarm", 6, 7.2, 0.48]] },
  { zh: "\u9435\u76FE\u8B77\u9001", en: "Iron escort", groups: [["shield", 4, 0, 1.35], ["scout", 8, 2.5, 0.67], ["medic", 1, 5.2, 1.8]] },
  { zh: "\u98DB\u7FFC\u8D8A\u95DC", en: "Glider raid", groups: [["glider", 5, 0, 1.05], ["swarm", 9, 3.5, 0.49], ["burrower", 3, 6, 1.38]] },
  { zh: "\u88C2\u5175\u540C\u6230\u9F13", en: "Splitters and war drums", groups: [["splitter", 6, 0, 0.92], ["war_drum", 2, 2.5, 2.3], ["vanguard", 5, 7, 0.98]] },
  { zh: "\u971C\u5CA9\u5DE8\u50CF\u4F86\u8972", en: "Frost Colossus assault", groups: [["swarm", 8, 0, 0.48], ["boss", 1, 3.7, 1], ["mist_beast", 4, 6, 1.05]] }
];
function makeEndlessWave(index) {
  const round = Math.max(0, Math.floor(index));
  const pattern = PATTERNS[round % PATTERNS.length];
  const countBoost = Math.min(2.5, round * 0.052);
  const bodyScale = Math.min(4.2, 0.93 + round * 0.088);
  const groups = pattern.groups.map(([role, count, startAt, interval]) => ({
    role,
    lane: 0,
    startAt,
    delayBefore: 0,
    count: role === "boss" ? 1 : Math.min(19, Math.round(count * (1 + countBoost))),
    interval: Math.max(0.34, interval / (1 + Math.min(0.75, round * 0.022))),
    hpMult: role === "boss" ? Math.min(3.6, 0.68 + round * 0.071) : bodyScale
  }));
  return {
    wave: round + 1,
    previewText: pattern.zh,
    previewEn: pattern.en,
    clearBonus: Math.min(160, 49 + round * 4 + (round % 5 === 4 ? 38 : 0)),
    groups
  };
}
var KEY = "lantern-bastion:endless-best-wave-v1";
function readEndlessBest() {
  try {
    return Math.max(0, Number.parseInt(localStorage.getItem(KEY) ?? "", 10) || 0);
  } catch {
    return 0;
  }
}
function storeEndlessBest(best) {
  try {
    localStorage.setItem(KEY, String(best));
  } catch {
  }
}

// src/evolutions.ts
var EVOLUTIONS = {
  siege: {
    id: "siege",
    tower: "arrow",
    zh: "\u7834\u7532\u91CD\u72D9",
    en: "Siege Marksman",
    color: 16753758,
    cost: 100,
    tipZh: "\u5C04\u5F97\u9060\uFF0C\u55AE\u767C\u7834\u7532 34%\uFF1B\u5C04\u901F\u8F03\u6162\uFF0C\u9069\u5408\u91CD\u7532\u540C\u9996\u9818\u3002",
    tipEn: "Long-range shot applies 34% armor break. Slower fire; best against armor.",
    stats: { range: 8.6, cooldown: 0.6, damage: 95, armorBreak: 0.34, armorBreakDuration: 3.4 }
  },
  volley: {
    id: "volley",
    tower: "arrow",
    zh: "\u591A\u7BAD\u9F4A\u767C",
    en: "Fan Volley",
    color: 16174690,
    cost: 100,
    tipZh: "\u4E00\u8F2A\u6700\u591A\u5C04\u5411 3 \u500B\u76EE\u6A19\uFF1B\u55AE\u7BAD\u8F03\u5F31\uFF0C\u4E0D\u518D\u7834\u7532\u3002",
    tipEn: "Up to 3 distinct targets per volley. Lower damage per bolt; no armor break.",
    stats: { range: 6.9, cooldown: 0.45, damage: 36, armorBreak: 0 }
  },
  icebind: {
    id: "icebind",
    tower: "frost",
    zh: "\u5B9A\u8EAB\u51B0\u5C01",
    en: "Icebind",
    color: 7986943,
    cost: 105,
    tipZh: "\u51CD\u505C\u7BC4\u570D\u5167\u6700\u591A 4 \u500B\u666E\u901A\u6575\u4EBA 0.85 \u79D2\uFF1B\u9996\u9818\u53EA\u6703\u6E1B\u901F\u3002",
    tipEn: "Freezes up to 4 regular enemies for 0.85s. Bosses are slowed, not frozen.",
    stats: { range: 5.6, cooldown: 1.2, damage: 23, slowPct: 0.48, slowDuration: 1.8, frostVuln: 0 }
  },
  brittle: {
    id: "brittle",
    tower: "frost",
    zh: "\u8106\u5316\u589E\u50B7",
    en: "Brittle Mark",
    color: 14989055,
    cost: 105,
    tipZh: "\u51CD\u5370\u6A19\u8A18\u6575\u4EBA 2.1 \u79D2\uFF0C\u4EE4\u4F62\u627F\u53D7\u50B7\u5BB3 +45%\uFF1B\u6E1B\u901F\u8F03\u5F31\u3002",
    tipEn: "Marks enemies for 2.1s so they take 45% more damage. Weaker slow.",
    stats: { range: 6.4, cooldown: 1.05, damage: 26, slowPct: 0.31, slowDuration: 2.1, frostVuln: 0.45 }
  },
  forked: {
    id: "forked",
    tower: "thunder",
    zh: "\u516B\u65B9\u8D70\u96F7",
    en: "Forked Storm",
    cost: 110,
    color: 11904511,
    tipZh: "\u6700\u591A\u8DF3\u64CA 8 \u6575\uFF1B\u96F7\u5F27\u8DF3\u5F97\u8F03\u9060\uFF0C\u9EBB\u75FA\u8F03\u77ED\u3002",
    tipEn: "Chains to 8 enemies farther apart, with a shorter stun.",
    stats: { chainCount: 8, chainRadius: 4.8, stunDuration: 0.16, damage: 79 }
  },
  stormlock: {
    id: "stormlock",
    tower: "thunder",
    zh: "\u9396\u96F7\u9663",
    en: "Stormlock",
    cost: 110,
    color: 8579327,
    tipZh: "\u96C6\u4E2D\u6700\u591A 3 \u6575\uFF0C\u6BCF\u64CA\u5B9A\u8EAB 0.52 \u79D2\uFF1B\u5C0D\u4E3B\u529B\u6575\u5718\u66F4\u7A69\u3002",
    tipEn: "Hits up to 3 targets with a .52s stun.",
    stats: { chainCount: 3, damage: 102, stunDuration: 0.52, chainFalloff: 0.94 }
  },
  shred: {
    id: "shred",
    tower: "blade",
    zh: "\u91CD\u5203\u5378\u7532",
    en: "Armor Shredder",
    cost: 100,
    color: 16745058,
    tipZh: "\u5378\u7532 +50% \u6613\u50B7\uFF0C\u7DAD\u6301 4.4 \u79D2\uFF1B\u7BC4\u570D\u7A0D\u7D30\u3002",
    tipEn: "50% vulnerability for 4.4s, in a smaller area.",
    stats: { armorBreak: 0.5, armorBreakDuration: 4.4, range: 3.7 }
  },
  whirl: {
    id: "whirl",
    tower: "blade",
    zh: "\u98DB\u8F2A\u6E05\u9663",
    en: "Whirlwind Blades",
    cost: 100,
    color: 16760688,
    tipZh: "\u52A0\u5BEC\u540C\u52A0\u5FEB\u65CB\u65AC\uFF0C\u7834\u7532\u8F03\u5F31\uFF0C\u9069\u5408\u6514\u622A\u5927\u7FA4\u3002",
    tipEn: "Faster, wider slashes with weaker armor break.",
    stats: { armorBreak: 0.29, range: 4.6, cooldown: 0.52, damage: 40 }
  },
  fortissimo: {
    id: "fortissimo",
    tower: "bell",
    zh: "\u6D2A\u9418\u6025\u9F13",
    en: "Rallying Chime",
    cost: 100,
    color: 16760408,
    tipZh: "\u8FD1\u8655\u9130\u5854\u653B\u901F +23%\uFF0C\u9418\u8207\u9418\u3001\u70FD\u706B\u5514\u758A\u52A0\u3002",
    tipEn: "23% faster attacks nearby. Does not stack with chimes or the beacon.",
    stats: { range: 5.4, buffRatePct: 0.23, buffDuration: 3.8, cooldown: 4.3 }
  },
  resonant: {
    id: "resonant",
    tower: "bell",
    zh: "\u9060\u8072\u9577\u9CF4",
    en: "Far-Reaching Chime",
    cost: 100,
    color: 16768932,
    tipZh: "\u66F4\u5927\u7BC4\u570D\u5167\u7DAD\u6301 +16% \u653B\u901F\uFF0C\u806F\u7D50\u5169\u908A\u9632\u7DDA\u3002",
    tipEn: "Sustains +16% attack speed across a wider radius.",
    stats: { range: 7.3, buffRatePct: 0.16, buffDuration: 4.8, cooldown: 4.6 }
  },
  heavyShell: {
    id: "heavyShell",
    tower: "mortar",
    zh: "\u55AE\u5FC3\u7206\u5F48",
    en: "Heavy Shell",
    cost: 115,
    color: 16749144,
    tipZh: "\u66F4\u9060\u5C04\u7A0B\u540C\u66F4\u91CD\u7206\u5FC3\u50B7\u5BB3\uFF0C\u7206\u5708\u7E2E\u7D30\u3002",
    tipEn: "Longer range and heavier impact in a tighter blast.",
    stats: { range: 10.2, splashRadius: 1.85, damage: 191, cooldown: 1.77 }
  },
  clusterShell: {
    id: "clusterShell",
    tower: "mortar",
    zh: "\u788E\u96F7\u5927\u7832",
    en: "Broad Bombard",
    cost: 115,
    color: 16761707,
    tipZh: "\u5927\u7206\u5708\u8986\u84CB\u7FA4\u6575\uFF0C\u7206\u5FC3\u50B7\u5BB3\u53CA\u5C04\u7A0B\u8F03\u4F4E\u3002",
    tipEn: "A much wider blast with lower impact damage and shorter range.",
    stats: { range: 8.9, splashRadius: 3.05, damage: 131, cooldown: 1.56 }
  },
  plague: {
    id: "plague",
    tower: "venom",
    zh: "\u5EE3\u7634\u6BD2\u9727",
    en: "Plague Mist",
    cost: 100,
    color: 12318849,
    tipZh: "\u6BD2\u9727\u8986\u84CB\u66F4\u5EE3\uFF0C\u524A\u5F31\u66F4\u591A\u6575\u4EBA\u5605\u6CBB\u7642\u3002",
    tipEn: "Larger toxic clouds spread healing reduction farther.",
    stats: { splashRadius: 2.65, poisonDps: 38, poisonSeconds: 4.3 }
  },
  caustic: {
    id: "caustic",
    tower: "venom",
    zh: "\u8755\u9AA8\u6FC3\u6BD2",
    en: "Caustic Venom",
    cost: 100,
    color: 6742921,
    tipZh: "\u6FC3\u6BD2\u6BCF\u79D2 61 \u50B7\u5BB3\uFF0C\u7BC4\u570D\u8F03\u7D30\u3002",
    tipEn: "61 poison damage per second in a tighter area.",
    stats: { splashRadius: 1.45, poisonDps: 61, poisonSeconds: 4.1, damage: 43 }
  },
  sunLance: {
    id: "sunLance",
    tower: "solar",
    zh: "\u65E5\u77DB\u7A7F\u9663",
    en: "Sun Lance",
    cost: 120,
    color: 16769678,
    tipZh: "\u5C04\u5F97\u66F4\u9060\uFF0C\u5C0D\u9996\u9818\uFF0F\u98DB\u884C\uFF0F\u91CD\u7532\u5A01\u529B\u66F4\u5F37\uFF0C\u7167\u5C04\u8F03\u6162\u3002",
    tipEn: "Longer range and stronger vs elites, at a slower rate.",
    stats: { range: 10.4, cooldown: 1.05, damage: 132, eliteMult: 1.63 }
  },
  quickSun: {
    id: "quickSun",
    tower: "solar",
    zh: "\u66C9\u5149\u75BE\u5C04",
    en: "Dawn Ray",
    cost: 120,
    color: 16754257,
    tipZh: "\u5FEB\u901F\u9023\u5C04\u6E05\u524D\u6392\uFF0C\u6BCF\u675F\u5A01\u529B\u8F03\u5F31\u3002",
    tipEn: "Very fast beams sweep the front line; lower power per ray.",
    stats: { range: 8.8, cooldown: 0.59, damage: 100, eliteMult: 1.28 }
  },
  tempest: {
    id: "tempest",
    tower: "wind",
    zh: "\u65B7\u6F6E\u66B4\u98A8",
    en: "Tempest",
    cost: 105,
    color: 12186875,
    tipZh: "\u5F37\u98A8\u63A8\u5F97\u66F4\u9060\u3001\u6E1B\u901F\u66F4\u91CD\uFF0C\u96C6\u4E2D\u6700\u591A 4 \u500B\u6575\u4EBA\u3002",
    tipEn: "Shoves enemies farther and slows them harder, up to 4 targets.",
    stats: { knockback: 2.45, slowPct: 0.38, slowDuration: 1.35, targetLimit: 4 }
  },
  gale: {
    id: "gale",
    tower: "wind",
    zh: "\u516B\u9762\u6383\u98A8",
    en: "Eightfold Gale",
    cost: 105,
    color: 7788784,
    tipZh: "\u66F4\u5927\u7BC4\u570D\u6253\u6700\u591A 9 \u6575\uFF0C\u6BCF\u4E0B\u63A8\u529B\u8F03\u5F31\u3002",
    tipEn: "Hits up to 9 enemies in a larger area, with a gentler shove.",
    stats: { range: 6.35, knockback: 1.3, targetLimit: 9, damage: 64 }
  },
  binding: {
    id: "binding",
    tower: "arcane",
    zh: "\u9577\u5370\u7981\u5492",
    en: "Binding Sigil",
    cost: 115,
    color: 14334463,
    tipZh: "\u9060\u8DDD\u5C01\u6280 4.6 \u79D2\uFF0C\u55AE\u4E0B\u50B7\u5BB3\u8F03\u4F4E\u3002",
    tipEn: "Silences for 4.6s at longer range, with lighter damage.",
    stats: { range: 8.2, damage: 83, silenceSeconds: 4.6 }
  },
  exorcism: {
    id: "exorcism",
    tower: "arcane",
    zh: "\u93AE\u90AA\u91CD\u7B26",
    en: "Exorcist Seal",
    cost: 115,
    color: 15640571,
    tipZh: "\u66F4\u5FEB\u91CD\u64CA\u6F5B\u884C\u540C\u524D\u6392\uFF0C\u5C01\u6280\u6642\u9593\u8F03\u77ED\u3002",
    tipEn: "Faster, harder strikes with a shorter silence.",
    stats: { range: 6.9, damage: 124, cooldown: 0.82, silenceSeconds: 2.25 }
  }
};
var evolutionChoices = (tower) => Object.values(EVOLUTIONS).filter((evolution) => evolution.tower === tower);

// src/combatRules.ts
var TARGET_MODES = ["front", "health", "fast", "shield"];
var nextBattleSpeed = (speed) => speed === 1 ? 2 : speed === 2 ? 3 : 1;
var earlyWaveGold = (remaining) => Number.isFinite(remaining) ? Math.min(21, Math.max(0, Math.floor(remaining * 1.5))) : 0;
var BEACON_SECONDS = 6;
var BEACON_COOLDOWN = 34;
var BEACON_RATE = 0.35;
var bellSurcharge = (alreadyBuilt) => Math.min(60, Math.max(0, alreadyBuilt) * 20);
function compareTargets(a, b, mode) {
  const nearGate = a.lane === b.lane ? b.progress - a.progress : a.routeLength * (1 - a.progress) - b.routeLength * (1 - b.progress);
  const preference = mode === "health" ? b.hp - a.hp : mode === "fast" ? b.speed - a.speed : mode === "shield" ? Number(b.shield) - Number(a.shield) : 0;
  return preference || nearGate || a.id - b.id;
}
function assessStars(hp, maxHp) {
  if (!Number.isFinite(hp) || !Number.isFinite(maxHp) || hp <= 0 || maxHp <= 0) return 0;
  return hp >= maxHp ? 3 : hp >= Math.ceil(maxHp * 0.6) ? 2 : 1;
}
var STAR_KEY = "lantern-bastion:campaign-stars-v1";
function readStageStars() {
  try {
    const raw = JSON.parse(localStorage.getItem(STAR_KEY) ?? "{}");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([, value]) => value === 1 || value === 2 || value === 3));
  } catch {
    return {};
  }
}
function storeStageStars(best) {
  try {
    localStorage.setItem(STAR_KEY, JSON.stringify(best));
  } catch {
  }
}

// src/campaignUnits.ts
var tiers = (rows) => rows.map(([name, cost, range, cooldown, damage, desc, options], i) => ({ level: i + 1, name, cost, range, cooldown, damage, desc, ...options }));
var EXTRA_TOWER_ORDER = ["mortar", "venom", "solar", "wind", "arcane"];
var EXTRA_TOWERS = {
  mortar: { id: "mortar", title: "\u9707\u5C71\u7832", shortRole: "\u9060\u7A0B\u5EF6\u6642\u7206\u7834", counterTag: "\u7FA4\u6575\u30FB\u5206\u88C2", accentColor: "#ff9c58", tiers: tiers([
    ["\u9707\u5C71\u9676\u7832", 94, 7.8, 2.15, 64, "\u7832\u5F48\u5EF6\u6642\u843D\u5730\uFF0C\u70B8\u50B7\u5708\u5167\u5730\u9762\u6575\u8ECD\uFF1B\u98DB\u884C\u6575\u8ECD\u53EA\u53D7\u5C11\u91CF\u50B7\u5BB3\u3002", { splashRadius: 1.75 }],
    ["\u8D64\u7210\u81FC\u70AE", 108, 8.45, 1.98, 96, "\u88DD\u85E5\u5347\u7D1A\uFF0C\u7206\u70B8\u76F4\u5F91\u52A0\u5927\uFF0C\u5C0D\u5217\u968A\u91CD\u7532\u6709\u6548\u3002", { splashRadius: 2.05 }],
    ["\u5D29\u5DBD\u5DE8\u70AE", 166, 9.35, 1.72, 142, "\u539A\u58C1\u91CD\u70AE\u58D3\u5236\u5927\u7FA4\u6575\u8ECD\uFF0C\u7206\u5FC3\u50B7\u5BB3\u6700\u9AD8\u3002", { splashRadius: 2.35 }]
  ]) },
  venom: { id: "venom", title: "\u9752\u7634\u7F48", shortRole: "\u6301\u7E8C\u6BD2\u50B7\u30FB\u7981\u7642", counterTag: "\u85E5\u5E2B\u30FB\u91CD\u7532", accentColor: "#a9ef72", tiers: tiers([
    ["\u9752\u7634\u8349\u7F48", 76, 5.5, 1.36, 17, "\u6BD2\u6C23\u8513\u5EF6\u5230\u76EE\u6A19\u8EAB\u65C1\uFF0C\u6301\u7E8C\u6263\u8840\uFF1B\u53D7\u6BD2\u8005\u7372\u5F97\u5605\u6CBB\u7642\u6E1B\u5C11\u4E03\u6210\u3002", { splashRadius: 1.3, poisonDps: 15, poisonSeconds: 3 }],
    ["\u767E\u8349\u6BD2\u9F0E", 90, 6.15, 1.24, 25, "\u66F4\u5927\u6BD2\u9727\uFF0C\u6301\u7E8C\u6642\u9593\u589E\u52A0\uFF1B\u540C\u985E\u4E2D\u6BD2\u5237\u65B0\u800C\u5514\u758A\u52A0\u3002", { splashRadius: 1.53, poisonDps: 25, poisonSeconds: 3.5 }],
    ["\u842C\u8831\u9752\u9F0E", 140, 6.8, 1.08, 35, "\u6BD2\u6C23\u53EF\u8986\u84CB\u9577\u968A\uFF0C\u5F37\u529B\u524A\u5F31\u91AB\u7642\u652F\u63F4\u3002", { splashRadius: 1.75, poisonDps: 39, poisonSeconds: 3.8 }]
  ]) },
  solar: { id: "solar", title: "\u66DC\u967D\u93E1", shortRole: "\u9577\u5C04\u7A0B\u5149\u675F\u30FB\u7834\u9663", counterTag: "\u98DB\u884C\u30FB\u91CD\u7532\u9996\u9818", accentColor: "#ffe5a0", tiers: tiers([
    ["\u66DC\u967D\u9285\u9451", 105, 7.5, 1.1, 54, "\u81EA\u52D5\u7784\u6E96\u98DB\u6575\u3001\u91CD\u7532\u540C\u9996\u9818\u4E26\u52A0\u50B7\uFF1B\u4EA6\u53EF\u624B\u52D5\u5207\u63DB\u512A\u5148\u76EE\u6A19\u3002", { eliteMult: 1.3 }],
    ["\u6D41\u91D1\u7167\u9B44\u93E1", 120, 8.3, 0.96, 76, "\u51DD\u7DF4\u5149\u675F\uFF0C\u5C0D\u9996\u9818\u8B77\u7532\u9663\u66F4\u6709\u6548\u3002", { eliteMult: 1.34 }],
    ["\u4E5D\u65E5\u795E\u93E1", 172, 9.1, 0.83, 108, "\u9060\u7A0B\u9AD8\u50B7\uFF0C\u6349\u7DCA\u9996\u9818\u7834\u9632\u6642\u96C6\u706B\u3002", { eliteMult: 1.39 }]
  ]) },
  wind: { id: "wind", title: "\u5FA1\u98A8\u5E61", shortRole: "\u77ED\u8DDD\u63A7\u5834\u30FB\u64CA\u9000", counterTag: "\u98DB\u884C\u30FB\u885D\u92D2", accentColor: "#93f3f2", tiers: tiers([
    ["\u5FA1\u98A8\u9748\u5E61", 75, 4.3, 2.05, 25, "\u9663\u98A8\u63A8\u9000\u8FD1\u6575\uFF0C\u984D\u5916\u50B7\u5BB3\u98DB\u6575\uFF1B\u9996\u9818\u5514\u6703\u88AB\u63A8\u9000\u3002", { knockback: 1.25, slowPct: 0.17, slowDuration: 0.8, targetLimit: 4 }],
    ["\u7834\u6D6A\u65CB\u5E61", 91, 4.9, 1.82, 38, "\u4E00\u53E3\u6C23\u63A8\u9000\u66F4\u591A\u6575\u4EBA\uFF0C\u7DE9\u901F\u66F4\u5F37\u3002", { knockback: 1.48, slowPct: 0.21, slowDuration: 1, targetLimit: 5 }],
    ["\u8FF4\u5929\u98DB\u5E61", 140, 5.45, 1.62, 59, "\u70C8\u98A8\u6253\u6563\u8ECD\u9663\uFF1B\u547D\u4E2D\u96F7\u9663\u9996\u9818\u53EF\u524A\u5F31\u885D\u92D2\u3002", { knockback: 1.7, slowPct: 0.25, slowDuration: 1.15, targetLimit: 6 }]
  ]) },
  arcane: { id: "arcane", title: "\u93AE\u9B42\u7B26\u53F0", shortRole: "\u9A45\u6563\u30FB\u63ED\u96B1", counterTag: "\u6F5B\u884C\u30FB\u6230\u9F13", accentColor: "#dcb0ff", tiers: tiers([
    ["\u93AE\u9B42\u77F3\u53F0", 92, 5.75, 1.2, 41, "\u81EA\u52D5\u512A\u5148\u6253\u6F5B\u884C\u8005\u6216\u6230\u9F13\u5175\uFF1B\u80FD\u63ED\u9732\u6575\u8ECD\u4E26\u77ED\u66AB\u5C01\u4F4F\u7279\u6B8A\u80FD\u529B\u3002", { silenceSeconds: 2.4 }],
    ["\u93AE\u9B42\u6CD5\u8F2A", 110, 6.25, 1.03, 63, "\u63ED\u9732\u6642\u9593\u5EF6\u9577\uFF0C\u7834\u9664\u53EC\u7FA4\u9996\u9818\u8B77\u5492\u3002", { silenceSeconds: 2.8 }],
    ["\u93AE\u9B42\u5929\u58C7", 162, 7, 0.94, 92, "\u9060\u7A0B\u9A45\u6563\uFF0C\u514B\u5236\u6F5B\u884C\u3001\u91AB\u7642\u3001\u6230\u9F13\u540C\u53EC\u7FA4\u9996\u9818\u3002", { silenceSeconds: 3.05 }]
  ]) }
};
var foe = (role, name, shortTag, guideDesc, baseHp, speed, gold2, coreDamage, arrowMult = 1, thunderMult = 1, bladeMult = 1) => ({ role, name, shortTag, guideDesc, baseHp, speed, gold: gold2, coreDamage, arrowMult, thunderMult, bladeMult });
var EXTRA_ENEMY_ORDER = ["vanguard", "burrower", "medic", "glider", "splitter", "war_drum"];
var EXTRA_ENEMIES = {
  vanguard: foe("vanguard", "\u71FC\u7532\u5148\u92D2", "\u91CD\u7532\u885D\u92D2 \xB7 \u5F31\u9EDE\uFF1A\u66DC\u967D\u93E1", "\u524D\u6BB5\u9010\u6B65\u52A0\u901F\uFF1B\u91CD\u7532\u53EF\u64CB\u7BAD\u540C\u65AC\u64CA\uFF0C\u66DC\u967D\u5149\u675F\u6216\u65CB\u5203\u7834\u7532\u53EF\u4EE5\u5C0D\u4ED8\u3002", 235, 1.88, 22, 3, 0.57, 1.15, 0.86),
  burrower: foe("burrower", "\u947D\u5730\u5F71\u730A", "\u9593\u6B47\u6F5B\u884C \xB7 \u5F31\u9EDE\uFF1A\u93AE\u9B42\u7B26\u53F0", "\u6D88\u5931\u55BA\u6CE5\u9762\u4E4B\u4E0B\uFF0C\u5927\u90E8\u5206\u5854\u66AB\u6642\u7121\u6CD5\u9396\u5B9A\uFF1B\u7B26\u53F0\u53EF\u76F4\u63A5\u63ED\u9732\uFF0C\u7832\u64CA\u8207\u6BD2\u6C23\u53EF\u6CE2\u53CA\u3002", 94, 2.52, 15, 2),
  medic: foe("medic", "\u56DE\u751F\u85E5\u5E2B", "\u8FD1\u8DDD\u6CBB\u7642 \xB7 \u5F31\u9EDE\uFF1A\u9752\u7634\u7F48", "\u5B9A\u671F\u6CBB\u7642\u9644\u8FD1\u53D7\u50B7\u540C\u4F34\uFF1B\u9752\u7634\u6E1B\u5C11\u7372\u5F97\u5605\u6CBB\u7642\uFF0C\u93AE\u9B42\u53EF\u4EE4\u85E5\u5E2B\u66AB\u505C\u65BD\u6CD5\u3002", 112, 2.18, 17, 1),
  glider: foe("glider", "\u98DB\u7FCE\u7FFC\u6C11", "\u4F4E\u7A7A\u6ED1\u7FD4 \xB7 \u5F31\u9EDE\uFF1A\u5FA1\u98A8\u5E61\uFF0F\u66DC\u967D\u93E1", "\u98DB\u904E\u5730\u9762\u7832\u706B\u540C\u5200\u9663\uFF0C\u4F7F\u7528\u5FA1\u98A8\u5E61\u64CA\u9000\uFF0C\u6216\u8005\u805A\u5149\u540C\u843D\u96F7\u64CA\u843D\u3002", 116, 3.17, 17, 2, 1, 1.17, 0.2),
  splitter: foe("splitter", "\u88C2\u6676\u7532\u87F2", "\u5012\u4E0B\u5206\u88C2 \xB7 \u5F31\u9EDE\uFF1A\u9707\u5C71\u7832", "\u88AB\u64CA\u7834\u5F8C\u5206\u6210\u5169\u96BB\u5C0F\u578B\u7FA4\u87F2\uFF0C\u7BC4\u570D\u653B\u64CA\u53EF\u4E00\u6B21\u6E05\u8D70\uFF1B\u5DF2\u5C01\u5492\u5C31\u5514\u6703\u5206\u88C2\u3002", 147, 1.95, 15, 2, 0.9, 1.1, 1),
  war_drum: foe("war_drum", "\u8E0F\u9663\u9F13\u624B", "\u8ECD\u9F13\u52A0\u901F \xB7 \u5F31\u9EDE\uFF1A\u93AE\u9B42\u7B26\u53F0", "\u9644\u8FD1\u6575\u8ECD\u7372\u5F97\u52A0\u901F\uFF0C\u96E2\u958B\u7BC4\u570D\u6548\u679C\u6D88\u5931\u3002\u7B26\u53F0\u6703\u5C01\u4F4F\u9F13\u624B\u80FD\u529B\u3002", 145, 1.92, 22, 2)
};

// src/campaignConfig.ts
var CAMPAIGN_STAGE_ORDER = [
  "jade_bamboo",
  "iron_forge",
  "cloud_temple",
  "salt_marsh",
  "sunken_ruins",
  "scarlet_city",
  "storm_citadel"
];
var vec = ([x, y, z]) => ({ x, y, z });
var lanes = (...routes) => ({ lanes: routes.map((route) => route.map(vec)) });
var slots = (p) => p.map(([x, y, z, label], id) => ({ x, y, z, label, id }));
var CAMPAIGN_LAYOUTS = {
  jade_bamboo: lanes(
    [[-13, 0.32, -7], [-8, 0.4, -7], [-4, 0.48, -4], [-5, 0.48, 0], [-8, 0.45, 4], [-4, 0.47, 6], [2, 0.58, 4], [6, 0.72, 2], [12, 0.83, 2]]
  ),
  iron_forge: lanes(
    [[-13, 0.65, 5], [-8, 0.78, 5], [-4, 0.93, 2], [-3, 1.18, -3], [2, 1.38, -4], [7, 1.61, -1], [12, 1.71, -1]],
    [[-12, 0.62, -8], [-6, 0.73, -8], [-1, 1.04, -6], [2, 1.38, -4], [7, 1.61, -1], [12, 1.71, -1]]
  ),
  cloud_temple: lanes(
    [[-13, 0.88, 7], [-8, 1.12, 6], [-6, 1.39, 1], [-2, 1.63, -2], [2, 1.67, -2], [7, 1.89, 1], [12, 2.2, 1]],
    [[-13, 1.1, -7], [-8, 1.29, -7], [-4, 1.51, -6], [-2, 1.63, -2], [2, 1.67, -2], [7, 1.89, 1], [12, 2.2, 1]]
  ),
  salt_marsh: lanes(
    [[-13, 0.41, -7], [-8, 0.46, -7], [-5, 0.51, -3], [0.4, 0.55, -3], [4, 0.66, -1], [8, 0.7, 0], [12, 0.77, 0]],
    [[-13, 0.42, 7], [-10, 0.44, 7], [-7, 0.49, 4], [-2, 0.54, 5], [2, 0.62, 3], [5, 0.67, 2], [8, 0.7, 0], [12, 0.77, 0]]
  ),
  sunken_ruins: lanes(
    [[-12, 1.5, 8], [-12, 1.31, 4], [-7, 1.16, 4], [-7, 0.93, -1], [-2, 0.76, -3], [2, 0.67, -3], [5, 0.6, 0], [11, 0.6, 0]],
    [[-12, 1.47, -8], [-7, 1.3, -8], [-4, 1.05, -6], [-2, 0.76, -3], [2, 0.67, -3], [5, 0.6, 0], [11, 0.6, 0]]
  ),
  scarlet_city: lanes(
    [[-13, 0.48, -7], [-9, 0.52, -7], [-6, 0.64, -5], [-6, 0.78, 2], [-1, 0.87, 2], [3, 1.04, -1], [7, 1.26, -1], [12, 1.48, -1]],
    [[-13, 0.49, 7], [-8, 0.63, 7], [-3, 0.75, 6], [1, 0.94, 5], [5, 1.12, 3], [7, 1.26, -1], [12, 1.48, -1]]
  ),
  storm_citadel: lanes(
    [[-13, 0.61, -8], [-8, 0.83, -8], [-5, 0.96, -5], [-4, 1.22, 0], [-1, 1.38, 2], [3, 1.53, 1], [6, 1.89, -3], [11, 2.39, -3]],
    [[-13, 0.69, 8], [-9, 0.85, 8], [-7, 1.15, 4], [-4, 1.34, 5], [-1, 1.38, 2], [3, 1.53, 1], [6, 1.89, -3], [11, 2.39, -3]]
  )
};
var SOCKETS = {
  jade_bamboo: slots([[-9, 0.42, -4.5, "\u9752\u7AF9\u5916\u54E8"], [-6.58, 0.48, -1.83, "\u5C71\u5F91\u65E9\u9632"], [-2.3, 0.38, -6.5, "\u5317\u9A5B\u77F3\u58A9"], [-10.7, 0.35, 1, "\u77F3\u968E\u5148\u92D2"], [-3.2, 0.43, 2.1, "\u56DE\u98A8\u53F0"], [-6.4, 0.38, 8.8, "\u66F2\u5F91\u8F49\u89D2"], [0.4, 0.53, 6.9, "\u7AF9\u5F71\u5F8C\u885B"], [5.3, 0.65, 5.4, "\u95DC\u9580\u5357\u7FFC"], [8.4, 0.7, -0.4, "\u53E4\u9053\u77AD\u81FA"]]),
  iron_forge: slots([[-9, 0.66, 2.7, "\u5357\u7210\u5916\u67B6"], [-6, 0.82, 5.9, "\u7194\u9435\u68E7\u53F0"], [-7.8, 0.66, -5.9, "\u5317\u7926\u521D\u54E8"], [-0.6, 1.2, -8.6, "\u5317\u5CA9\u9AD8\u53F0"], [-1.1, 1.04, 0, "\u7210\u908A\u77AD\u53F0"], [1.2, 1.31, -1.1, "\u9435\u6A4B\u4E2D\u6A1E"], [3.8, 1.36, -6.2, "\u96D9\u8DEF\u706B\u53E3"], [6.1, 1.42, 2.6, "\u8D64\u7210\u5B88\u53F0"], [9.6, 1.62, -3.8, "\u7926\u9580\u5074\u5854"]]),
  cloud_temple: slots([[-9.3, 1.04, 3.4, "\u5357\u68E7\u521D\u671B"], [-4.7, 1.38, 4.3, "\u96F2\u6E21\u7D22\u6A4B"], [-9.4, 1.15, -4.65, "\u5317\u5D16\u807D\u98A8"], [-5.4, 1.33, -8.1, "\u5317\u98A8\u5DD6\u81FA"], [-4.8, 1.52, -3.45, "\u5169\u6A4B\u6CD5\u58C7"], [0.3, 1.46, 0.75, "\u61F8\u7A7A\u6CD5\u5EA7"], [3.8, 1.64, -4.5, "\u89C0\u661F\u5074\u81FA"], [7, 1.81, 3.75, "\u9053\u89C0\u524D\u57D5"], [9.5, 1.91, -1.95, "\u6BBF\u9580\u5916\u885B"]]),
  salt_marsh: slots([[-10, 0.42, -4.7, "\u5317\u6FA4\u671B\u81FA"], [-5.07, 0.42, -6.41, "\u8606\u8569\u5317\u5EA7"], [-9.9, 0.46, 4.35, "\u5357\u6FA4\u671B\u81FA"], [-5.5, 0.42, 7.35, "\u6728\u6A4B\u5357\u5EA7"], [-3.7, 0.51, -0.65, "\u8606\u9593\u4E2D\u81FA"], [0.25, 0.53, 0.15, "\u6FA4\u5FC3\u70AE\u4F4D"], [2.2, 0.5, -5.75, "\u6C34\u5BE8\u5317\u5074"], [5.3, 0.57, 4.63, "\u6C34\u9598\u5357\u5074"], [8.85, 0.61, -2.6, "\u5BE8\u9580\u5F29\u4F4D"], [10.6, 0.66, 2.5, "\u672B\u6BB5\u77AD\u81FA"]]),
  sunken_ruins: slots([[-9.2, 1.23, 6.15, "\u77F3\u6901\u524D\u5BA4"], [-9.2, 1.17, 1.17, "\u6C89\u9675\u6A6B\u5ECA"], [-9.1, 1.25, -5.85, "\u51B7\u71C8\u5165\u53E3"], [-5.6, 1.11, -9.6, "\u5BD2\u77F3\u5893\u5ECA"], [-4.24, 0.89, 0.04, "\u4E2D\u6BBF\u77F3\u67F1"], [0.6, 0.67, -5.59, "\u51A5\u71ED\u81FA\u5EA7"], [1.5, 0.66, 0.2, "\u53E4\u9675\u6298\u8FD4"], [5.8, 0.64, 2.61, "\u77F3\u885B\u9577\u58A9"], [8.25, 0.62, -2.74, "\u5C01\u9675\u5F8C\u5EA7"], [10.1, 0.6, 3.15, "\u7D42\u9580\u5916\u53F0"]]),
  scarlet_city: slots([[-9, 0.52, -4.34, "\u5317\u8857\u524D\u6A13"], [-3.65, 0.6, -4.4, "\u6731\u96C0\u8857\u53E3"], [-9.4, 0.48, 4.6, "\u5357\u5DF7\u524D\u6A13"], [-5.5, 0.57, 4.45, "\u5357\u8857\u5F29\u9663"], [-3.2, 0.7, 0.25, "\u9418\u6A13\u4EA4\u53C9\u53E3"], [0, 0.85, -1.24, "\u5FA1\u8857\u5074\u574A"], [0.5, 0.93, 2.9, "\u7D2B\u91D1\u5DF7\u5916"], [5.35, 1.06, -3.65, "\u7687\u9580\u4E0B\u81FA"], [7.95, 1.23, 2.1, "\u5167\u57CE\u71C8\u5EA7"], [10, 1.35, -4, "\u7687\u57CE\u672B\u81FA"]]),
  storm_citadel: slots([[-10.3, 0.72, -5.32, "\u96F7\u5D16\u5317\u9996"], [-7.65, 0.88, -3.35, "\u88C2\u98A8\u6A4B\u81FA"], [-10.6, 0.79, 5.55, "\u5357\u5DBA\u524D\u92D2"], [-6.39, 1.01, 7.18, "\u61F8\u5D16\u5357\u5EA7"], [-1.77, 1.24, 5.56, "\u96D9\u5CF0\u5019\u98A8"], [-1.5, 1.22, -1.37, "\u5929\u9580\u4E2D\u6A1E"], [2.56, 1.62, -2.36, "\u96F7\u81FA\u61F8\u58C1"], [4.05, 1.49, 3.23, "\u6298\u8C37\u5F8C\u81FA"], [7.85, 1.98, 0.31, "\u672B\u57CE\u80CC\u98A8"], [8.6, 2.05, -5.86, "\u5929\u9580\u5916\u810A"]])
};
var waveBook = {
  jade_bamboo: [
    ["\u7AF9\u5F91\u75BE\u5F71\u65A5\u5019", "arrow", "\u7BAD\u6A13\u6CBF\u5F4E\u4F4D\u91CD\u8907\u96C6\u706B", ["scout", 8, 0]],
    ["\u7FE0\u7532\u5148\u92D2\u8B77\u8DEF", "mortar", "\u9707\u5C71\u7832\u53EF\u6253\u6210\u968A\u5148\u92D2\uFF0C\u66DC\u967D\u93E1\u524B\u91CD\u7532", ["vanguard", 3, 0, 0, 2.3], ["scout", 7, 2.5]],
    ["\u5730\u87EC\u7A74\u4F0F\u7A81\u8972", "arcane", "\u93AE\u9B42\u7B26\u53F0\u53EF\u63ED\u9732\u6F5B\u5730\u4F0F\u5175", ["burrower", 4, 0, 0, 1.9], ["swarm", 10, 4, 0, 0.48], ["scout", 5, 7]],
    ["\u7FE0\u7532\u593E\u5E36\u88C2\u5B62", "thunder", "\u7B49\u5B62\u9AD4\u88C2\u958B\u518D\u4EE5\u843D\u96F7\u6E05\u5834", ["vanguard", 4, 0, 0, 1.92], ["splitter", 4, 2.8], ["scout", 8, 6]],
    ["\u7AF9\u9B41\u91CD\u7532\u7834\u95DC", "solar", "\u66DC\u967D\u93E1\u5C0D\u4ED8\u7AF9\u9B41\u91CD\u7532\uFF1B\u7834\u9632\u671F\u96C6\u4E2D\u8F38\u51FA", ["vanguard", 3, 0, 0, 1.85], ["boss", 1, 3, 0, 1, 0.58], ["splitter", 4, 5.9], ["swarm", 12, 10, 0, 0.42]]
  ],
  iron_forge: [
    ["\u5357\u7210\u65A5\u5019\uFF0C\u5317\u7926\u5148\u92D2", "arrow", "\u5357\u5317\u53E3\u5404\u6709\u4E00\u968A\uFF0C\u5169\u7DDA\u90FD\u7559\u706B\u529B", ["scout", 8, 0, 0], ["vanguard", 2, 3.1, 1, 2.3]],
    ["\u5317\u7DDA\u539A\u7532\uFF0C\u5357\u7DDA\u88C2\u5B62", "mortar", "\u7832\u5F48\u53EF\u540C\u6642\u58D3\u5236\u7D50\u968A\u7926\u5175", ["shield", 4, 0, 1, 1.94], ["splitter", 4, 2, 0, 1.65], ["scout", 6, 7, 0]],
    ["\u7210\u5320\u6148\u91AB\u8DDF\u968A", "venom", "\u6BD2\u50B7\u6291\u5236\u540C\u968A\u6CBB\u7642\uFF0C\u5148\u524A\u91AB\u5175", ["vanguard", 5, 0, 0, 1.6], ["medic", 3, 2, 0, 2.1], ["scout", 10, 4.2, 1, 0.71]],
    ["\u6398\u571F\u8755\u706B\uFF0C\u9727\u7FBD\u593E\u653B", "arcane", "\u7B26\u53F0\u63ED\u9732\u5730\u5E95\u4F0F\u5175\uFF1B\u971C\u71C8\u7559\u6162\u706B\u7DDA", ["burrower", 6, 0, 0, 1.42], ["mist_beast", 4, 1.8, 1, 1.62], ["shield", 4, 8.2, 0, 1.5]],
    ["\u7194\u9444\u5DE8\u76E3\uFF0C\u5317\u7926\u589E\u63F4", "arcane", "\u7B26\u53F0\u5C01\u4F4F\u9996\u9818\u53EC\u7FA4\uFF0C\u9707\u5C71\u7832\u540C\u843D\u96F7\u6E05\u589E\u63F4", ["shield", 3, 0, 1, 1.9], ["boss", 1, 2.3, 0, 1, 0.65], ["splitter", 5, 5, 1, 1.2], ["swarm", 12, 8.8, 0, 0.45]]
  ],
  cloud_temple: [
    ["\u98A8\u68E7\u5169\u53E3\u65A5\u5019", "arrow", "\u77F3\u53F0\u540C\u6642\u671B\u4F4F\u5317\u5357\u6728\u6A4B", ["scout", 8, 0, 0], ["scout", 6, 3.2, 1, 0.82]],
    ["\u96F2\u7FD4\u98DB\u7FFC\u51FA\u73FE", "wind", "\u5FA1\u98A8\u5E61\u514B\u5236\u7A7A\u4E2D\u76EE\u6A19", ["glider", 6, 0, 0, 1.35], ["vanguard", 4, 2, 1, 1.55]],
    ["\u5FEB\u7FFC\u8B77\u9001\u5F15\u98A8\u9F13", "wind", "\u5FA1\u98A8\u5E61\u6514\u98DB\u7FFC\uFF0C\u7B26\u53F0\u53EF\u5C01\u4F4F\u9F13\u624B", ["glider", 8, 0, 1, 1.03], ["war_drum", 3, 2, 1, 2.1], ["scout", 8, 3, 0, 0.72]],
    ["\u5169\u6A4B\u9023\u885D\uFF0C\u9F13\u8072\u8D81\u52E2", "frost", "\u971C\u71C8\u5854\u5C07\u63D0\u901F\u968A\u4F0D\u91CD\u65B0\u62C9\u958B", ["mist_beast", 5, 0, 0, 1.44], ["war_drum", 4, 2, 1, 2], ["vanguard", 5, 4, 1, 1.65], ["glider", 6, 9, 0, 0.98]],
    ["\u5B64\u9DB4\u4F7F\u9060\u5F81", "wind", "\u5FA1\u98A8\u5E61\u514B\u9996\u9818\u75BE\u9663\uFF0C\u7B26\u53F0\u53EF\u5C01\u4F4F\u9F13\u98A8", ["glider", 6, 0, 0, 1.1], ["boss", 1, 2.8, 1, 1, 0.68], ["war_drum", 4, 4.8, 1, 2], ["mist_beast", 5, 8, 0, 1.2]]
  ],
  salt_marsh: [
    ["\u5317\u5824\u65A5\u5019\uFF0C\u5357\u6FA4\u88C2\u5B62", "thunder", "\u5169\u8DEF\u5165\u9598\uFF0C\u512A\u5148\u5728\u532F\u6D41\u53E3\u7E8C\u529B", ["scout", 8, 0, 0, 0.87], ["splitter", 3, 1.8, 1, 1.85]],
    ["\u8606\u5F71\u4F0F\u5175\u63DB\u7DDA", "arcane", "\u5169\u500B\u8606\u8DEF\u53E3\u90FD\u6709\u6F5B\u5730\u4F0F\u5175\uFF1B\u7B26\u53F0\u53EF\u63ED\u9732", ["burrower", 5, 0, 1, 1.44], ["scout", 10, 1.8, 0, 0.68], ["vanguard", 2, 7, 1, 2]],
    ["\u6FA4\u5FC3\u85E5\u5E2B\u96C6\u7D50", "venom", "\u5206\u5169\u7DDA\u7528\u6BD2\u50B7\u58D3\u4F4E\u6CBB\u7642", ["medic", 3, 0, 0, 2.2], ["shield", 4, 0.7, 0, 1.65], ["splitter", 5, 4.4, 1, 1.24]],
    ["\u534A\u9014\u98DB\u7FFC\u7A7F\u6FA4", "wind", "\u5916\u5824\u914D\u7F6E\u5FA1\u98A8\u5E61\uFF1B\u7B26\u53F0\u63ED\u9732\u5730\u9762\u4F0F\u5175", ["glider", 8, 0, 0, 1.12], ["burrower", 5, 2.5, 1, 1.45], ["swarm", 12, 6, 1, 0.45]],
    ["\u6CE5\u6FA4\u64C2\u9F13\u7A81\u570D", "mortar", "\u5BC6\u96C6\u90E8\u968A\u6015\u7832\uFF1B\u6BD2\u5854\u7559\u7D66\u91AB\u5175", ["war_drum", 4, 0, 1, 2.02], ["vanguard", 6, 1.8, 1, 1.31], ["medic", 3, 6, 1, 2.16], ["mist_beast", 5, 3.2, 0, 1.39]],
    ["\u8606\u738B\u62AC\u6F6E\uFF0C\u88C2\u5B62\u518D\u8D77", "arcane", "\u7B26\u53F0\u5C01\u53EC\u63F4\uFF1B\u843D\u96F7\u6E05\u5C0F\u602A\uFF0C\u9996\u9818\u7834\u7DBB\u518D\u96C6\u706B", ["splitter", 4, 0, 0, 1.4], ["boss", 1, 3.7, 1, 1, 0.73], ["medic", 3, 5, 1, 2.2], ["swarm", 14, 7, 0, 0.4], ["scout", 7, 12, 0, 0.78]]
  ],
  sunken_ruins: [
    ["\u77F3\u6901\u88C2\u5B62\u548C\u65A5\u5019", "thunder", "\u88C2\u5B62\u4EA1\u5F8C\u518D\u5206\u88C2\uFF0C\u5B88\u597D\u8F49\u89D2", ["splitter", 5, 0, 0, 1.4], ["scout", 8, 1.8, 1, 0.75]],
    ["\u51A5\u5ECA\u6F5B\u5730\u63DB\u7DDA", "arcane", "\u5169\u5074\u9577\u5ECA\u7528\u7B26\u53F0\u63ED\u9732\u4F0F\u5175", ["burrower", 6, 0, 1, 1.25], ["scout", 10, 2.4, 0, 0.72], ["mirror_shield", 2, 7.4, 1, 2.2]],
    ["\u93E1\u76FE\u63A9\u8B77\u51A5\u91AB", "venom", "\u6BD2\u5854\u58D3\u6CBB\u7642\uFF0C\u7834\u7532\u5854\u7559\u5C0D\u93E1\u76FE", ["mirror_shield", 5, 0, 0, 1.45], ["medic", 4, 2.2, 0, 1.78], ["splitter", 5, 5, 1, 1.2]],
    ["\u53E4\u9F13\u62C9\u5FEB\u51B7\u71C8\u4F0F\u7DDA", "mortar", "\u7832\u53F0\u6D88\u6EC5\u5BC6\u96C6\u7A81\u64CA\u968A", ["war_drum", 4, 0, 0, 1.9], ["vanguard", 6, 1.6, 0, 1.2], ["burrower", 5, 3.2, 1], ["glider", 6, 8, 1, 1.1]],
    ["\u4E03\u91CD\u77F3\u9580\u91CD\u7532", "solar", "\u66DC\u967D\u93E1\u5C0D\u9AD8\u8840\u91CF\u5B88\u885B\uFF1B\u5FA1\u98A8\u5E61\u5B88\u98DB\u7FFC", ["shield", 7, 0, 1, 1.42], ["mirror_shield", 4, 4.5, 0, 1.8], ["glider", 6, 6, 1, 0.97], ["medic", 3, 7.4, 0, 2.2]],
    ["\u93AE\u9675\u77F3\u885B\u9589\u7532", "solar", "\u66DC\u967D\u93E1\u5C0D\u4ED8\u9589\u7532\uFF0C\u77F3\u885B\u9732\u6838\u6642\u518D\u96C6\u706B", ["mirror_shield", 4, 0, 1, 1.55], ["boss", 1, 3, 0, 1, 0.79], ["splitter", 6, 5, 1, 1.13], ["medic", 4, 7.5, 0, 1.9], ["swarm", 13, 10, 1, 0.42]]
  ],
  scarlet_city: [
    ["\u96D9\u574A\u5DE1\u8072", "arrow", "\u5148\u7A69\u4F4F\u5169\u689D\u9032\u57CE\u8DEF", ["scout", 9, 0, 0, 0.79], ["vanguard", 4, 1.5, 1, 1.48]],
    ["\u5357\u5DF7\u88C2\u5B62\uFF0C\u5317\u8857\u93E1\u76FE", "thunder", "\u9023\u96F7\u6536\u5B62\u5B50\uFF0C\u65CB\u5203\u62C6\u93E1\u7532", ["splitter", 6, 0, 1, 1.21], ["mirror_shield", 4, 1.7, 0, 1.56], ["scout", 8, 6, 1, 0.66]],
    ["\u98DB\u7FFC\u968A\u7A7F\u71C8\u9663", "wind", "\u5169\u8DEF\u7528\u5FA1\u98A8\u5E61\u5C0D\u7A7A", ["glider", 8, 0, 0, 1.02], ["glider", 6, 4, 1, 1.18], ["war_drum", 3, 1.7, 1, 2.25]],
    ["\u5BAE\u9580\u539A\u7532\u91AB\u968A", "venom", "\u6291\u5236\u91AB\u5175\u6CBB\u7642\uFF0C\u518D\u7528\u66DC\u967D\u93E1\u653B\u539A\u7532", ["vanguard", 8, 0, 1, 1.21], ["medic", 4, 0.9, 1, 1.95], ["shield", 6, 3.8, 0, 1.44], ["scout", 7, 10, 0, 0.68]],
    ["\u5317\u8857\u4E09\u5C64\u4F0F\u64CA", "arcane", "\u7B26\u53F0\u63ED\u9732\u6F5B\u5730\uFF0C\u7832\u5854\u6253\u6210\u5718\u968A\u4F0D", ["burrower", 7, 0, 0, 1.08], ["war_drum", 4, 3.8, 0, 1.91], ["swarm", 13, 5, 1, 0.4], ["mist_beast", 5, 9, 1, 1.13]],
    ["\u5FA1\u8857\u98DB\u7532\u7E3D\u653B", "wind", "\u5FA1\u98A8\u5E61\u653B\u98DB\u7FFC\uFF0C\u7B26\u53F0\u53EF\u5C01\u4F4F\u9F13\u540C\u91AB", ["glider", 9, 0, 1, 1.02], ["mirror_shield", 6, 1.4, 0, 1.35], ["medic", 4, 4.7, 0, 1.82], ["splitter", 6, 9, 1, 1.2]],
    ["\u7981\u8ECD\u7763\u738B\u6230\u9F13", "wind", "\u5FA1\u98A8\u5E61\u524B\u9996\u9818\u75BE\u9663\uFF0C\u7B26\u53F0\u5C01\u4F4F\u9F13\u98A8", ["war_drum", 4, 0, 1, 1.56], ["boss", 1, 3, 0, 1, 0.86], ["vanguard", 6, 2, 0, 1.28], ["glider", 9, 7, 1, 1.01], ["medic", 4, 10, 0, 1.95]]
  ],
  storm_citadel: [
    ["\u5169\u9053\u5148\u92D2\u5171\u9032", "mortar", "\u8FD1\u53E3\u5148\u901F\u5C04\uFF0C\u7832\u9663\u8B77\u5169\u7FFC\u4E2D\u6BB5", ["scout", 9, 0, 0, 0.83], ["vanguard", 5, 1.8, 1, 1.54]],
    ["\u96F7\u9053\u7834\u77F3\u8207\u88C2\u5B62", "thunder", "\u843D\u96F7\u6355\u6349\u5206\u88C2\u5F8C\u7684\u5C0F\u7FA4", ["splitter", 6, 0, 0, 1.33], ["shield", 5, 2.1, 1, 1.48], ["swarm", 11, 6, 1, 0.41]],
    ["\u4F0F\u5175\u8207\u9060\u7FFC\u540C\u95D6", "arcane", "\u7B26\u53F0\u63ED\u9732\u6F5B\u5730\uFF0C\u5FA1\u98A8\u5E61\u5B88\u7A7A", ["burrower", 7, 0, 0, 1.18], ["glider", 8, 1.5, 1, 1.1], ["scout", 6, 8, 0, 0.72]],
    ["\u98A8\u9698\u64C2\u9F13\uFF0C\u91AB\u5175\u58D3\u9663", "venom", "\u7528\u6E1B\u7642\u6291\u5236\u88DC\u7D66\uFF0C\u52FF\u8B93\u9F13\u624B\u904E\u4E2D\u6A4B", ["war_drum", 4, 0, 0, 1.88], ["vanguard", 7, 2, 0, 1.19], ["medic", 4, 1.6, 1, 2.02], ["mist_beast", 6, 5.2, 1, 1.27]],
    ["\u5C71\u53E3\u88C2\u5B62\u8207\u98DB\u7FFC", "wind", "\u5C0D\u7A7A\u540C\u7BC4\u570D\u5854\u4EA4\u53C9\u5C01\u9396\u532F\u6D41", ["glider", 10, 0, 1, 0.98], ["splitter", 7, 1.4, 0, 1.15], ["burrower", 6, 7, 0, 1.12], ["scout", 8, 10, 1, 0.68]],
    ["\u96D9\u8DEF\u91CD\u76FE\u9589\u9396", "solar", "\u7834\u7532\u548C\u66DC\u967D\u9060\u5C04\u5148\u6253\u539A\u76FE", ["mirror_shield", 7, 0, 1, 1.35], ["shield", 8, 2, 0, 1.25], ["medic", 4, 5, 1, 1.8], ["war_drum", 4, 9, 0, 1.9]],
    ["\u96F7\u5EAD\u7E3D\u653B", "mortar", "\u7832\u706B\u58D3\u7FA4\uFF1B\u7B26\u53F0\u63ED\u9732\u3001\u5FA1\u98A8\u5E61\u5C0D\u7A7A", ["swarm", 16, 0, 0, 0.38], ["vanguard", 7, 0.9, 1, 1.18], ["glider", 10, 5, 1, 0.97], ["burrower", 7, 6.8, 0, 1.04], ["medic", 4, 9, 0, 1.92]],
    ["\u96F7\u7344\u93AE\u738B\u64F2\u4EE4", "solar", "\u66DC\u967D\u93E1\u514B\u96F7\u7532\uFF1B\u6838\u5FC3\u7834\u9632\u6642\u5168\u529B\u96C6\u706B", ["vanguard", 5, 0, 0, 1.39], ["boss", 1, 3.2, 0, 1, 0.94], ["war_drum", 4, 3, 1, 1.75], ["glider", 8, 6.4, 1, 1.08], ["medic", 4, 10.2, 0, 2], ["splitter", 7, 11.6, 1, 1.14]]
  ]
};
var THEMES = {
  jade_bamboo: { title: "\u7FE0\u7AF9\u53E4\u9053", subtitle: "JADE BAMBOO TRAIL", summary: "\u7AF9\u6D77\u6668\u9727\u63A9\u4F4F\u86C7\u5F62\u77F3\u5F91\u3002\u7528\u8FF4\u5F4E\u7BC9\u53F0\u8B93\u7BAD\u6A13\u91CD\u8907\u6514\u622A\uFF0C\u518D\u5B88\u4F4F\u9580\u524D\u6700\u5F8C\u4E00\u500B\u8F49\u89D2\u3002", label: "\u8FF4\u5F4E\u55AE\u7DDA", boss: "\u7FE0\u7532\u7AF9\u9B41", accent: 9558636, ability: "armor", gold: 235, approach: ["\u7AF9\u5F91"], hint: "\u958B\u5C40\u5148\u5B88\u897F\u9762\u5169\u500B\u8FF4\u5F4E\uFF0C\u7559\u93AE\u9B42\u7B26\u53F0\u61C9\u4ED8\u5F8C\u7E8C\u6F5B\u5730\u4F0F\u5175\u3002", camera: { x: 2, y: 24, z: 27.8 } },
  iron_forge: { title: "\u8D64\u7210\u7926\u95DC", subtitle: "CINNABAR FORGE", summary: "\u7210\u706B\u6620\u7167\u9ED1\u77F3\u68E7\u6A4B\uFF1B\u5357\u7926\u9053\u8207\u5317\u7210\u68E7\u532F\u5165\u4E00\u689D\u9435\u6A4B\u3002\u706B\u7832\u53EF\u4EE5\u540C\u6642\u6E05\u7406\u5728\u6A4B\u4E0A\u64E0\u6210\u4E00\u7DDA\u7684\u6575\u7FA4\u3002", label: "\u7194\u7210\u96D9\u68E7", boss: "\u7194\u9444\u5DE8\u76E3", accent: 16747593, ability: "swarm", gold: 270, approach: ["\u5357\u7926\u9053", "\u5317\u7210\u68E7"], hint: "\u5317\u7210\u5148\u92D2\u8207\u5357\u9053\u65A5\u5019\u8D70\u4E0D\u540C\u8DEF\uFF0C\u9996\u6CE2\u8981\u7559\u5169\u7DDA\u706B\u529B\u3002", camera: { x: 2.2, y: 25, z: 28.5 } },
  cloud_temple: { title: "\u61F8\u96F2\u9053\u89C0", subtitle: "TEMPLE ABOVE CLOUDS", summary: "\u5357\u5317\u5169\u689D\u61F8\u68E7\u7A7F\u904E\u96F2\u6D77\uFF0C\u4E0A\u5230\u4E2D\u592E\u9AD8\u81FA\u5F8C\u532F\u5165\u9053\u89C0\u3002\u98DB\u7FFC\u968A\u903C\u4F60\u5728\u8996\u91CE\u597D\u7684\u77F3\u5EA7\u5B89\u6392\u5C0D\u7A7A\u3002", label: "\u61F8\u7A7A\u68E7\u6A4B", boss: "\u5B64\u9DB4\u5F15\u98A8\u4F7F", accent: 10217215, ability: "haste", gold: 280, approach: ["\u5357\u96F2\u68E7", "\u5317\u77F3\u6A4B"], hint: "\u5169\u68E7\u7686\u6709\u98DB\u7FFC\uFF0C\u7B2C\u4E8C\u6CE2\u958B\u59CB\u8981\u6E96\u5099\u5FA1\u98A8\u5E61\u3002", camera: { x: 4, y: 25.6, z: 29.4 } },
  salt_marsh: { title: "\u9E7D\u6FA4\u6C34\u5BE8", subtitle: "SALTMARSH STOCKADE", summary: "\u8606\u8466\u6DFA\u7058\u5207\u51FA\u5357\u5317\u5169\u689D\u6728\u9053\uFF0C\u6700\u5F8C\u540C\u62B5\u5BE8\u9580\u6C34\u9598\u3002\u88DD\u597D\u96D9\u7DDA\u9632\u79A6\uFF0C\u6BD4\u5B88\u4F4F\u4E00\u500B\u5165\u53E3\u91CD\u8981\u3002", label: "\u6C34\u9598\u96D9\u8DEF", boss: "\u62AC\u6F6E\u8606\u738B", accent: 12829815, ability: "swarm", gold: 305, approach: ["\u5317\u8606\u7058", "\u5357\u6728\u78BC\u982D"], hint: "\u6FA4\u5FC3\u7684\u70AE\u4F4D\u80FD\u652F\u63F4\u5169\u8DEF\u3002\u6B21\u6CE2\u7684\u4F0F\u5175\u6703\u7531\u5357\u6FA4\u5148\u51FA\u3002", camera: { x: 2, y: 26.6, z: 29.5 } },
  sunken_ruins: { title: "\u5E7D\u6DF5\u53E4\u9675", subtitle: "THE SUNKEN NECROPOLIS", summary: "\u51B7\u7D2B\u51A5\u71C8\u7167\u51FA\u5C64\u5C64\u4E0B\u6C89\u7684\u77F3\u5ECA\u3002\u5357\u5317\u5206\u9053\u8F49\u5165\u4E3B\u6BBF\uFF0C\u72F9\u7A84\u7684\u5408\u6D41\u53E3\u9069\u5408\u7832\u64CA\u8207\u9023\u96F7\u3002", label: "\u96D9\u8DEF\u4E0B\u6C89\u77F3\u5ECA", boss: "\u93AE\u9675\u77F3\u885B", accent: 11569914, ability: "armor", gold: 310, approach: ["\u5357\u69E8\u5ECA", "\u5317\u51B7\u71C8\u9580"], hint: "\u5169\u7FFC\u7BC9\u53F0\u90FD\u53EF\u6514\u622A\u5206\u88C2\u5B62\u9AD4\uFF1B\u7B2C\u4E8C\u6CE2\u518D\u5B89\u6392\u7167\u5730\u7684\u65E5\u8F2A\u5854\u3002", camera: { x: 1.4, y: 25.2, z: 28.2 } },
  scarlet_city: { title: "\u8D64\u71C8\u7687\u57CE", subtitle: "SCARLET LANTERN CITY", summary: "\u98DB\u6A90\u3001\u7D05\u7246\u8207\u6210\u6392\u6731\u71C8\u628A\u7687\u57CE\u5206\u6210\u5317\u8857\u53CA\u5357\u574A\u3002\u6575\u8ECD\u6CBF\u5169\u689D\u8857\u9053\u4EA4\u932F\u9032\u57CE\uFF0C\u6700\u7D42\u903C\u5411\u5167\u5BAE\u3002", label: "\u5357\u5317\u574A\u5DF7", boss: "\u8D64\u65CC\u7981\u8ECD\u7763\u738B", accent: 16735328, ability: "haste", gold: 335, approach: ["\u5317\u5E02\u8857", "\u5357\u5BAE\u574A"], hint: "\u5317\u65E9\u53E3\u5148\u9020\u7BAD\u6A13\uFF1B\u7B2C\u4E8C\u5EA7\u5B88\u5357\u574A\uFF0C\u96A8\u5F8C\u9810\u7559\u8CC7\u91D1\u6DFB\u5FA1\u98A8\u5E61\u5C0D\u7A7A\u3002", camera: { x: 2.1, y: 26.2, z: 29.2 } },
  storm_citadel: { title: "\u96F7\u9706\u5929\u9580", subtitle: "THUNDERGATE CITADEL", summary: "\u96EA\u6697\u7FA4\u5D16\u6258\u8D77\u5357\u5317\u5169\u689D\u6298\u8C37\u68E7\u9053\u3002\u96F7\u524D\u96F2\u53F0\u662F\u806F\u9632\u95DC\u9375\uFF0C\u672B\u6BB5\u5761\u8DEF\u5247\u662F\u93AE\u738B\u9732\u6838\u6642\u7684\u6700\u5F8C\u5C04\u754C\u3002", label: "\u5C94\u8C37\u7D42\u6230", boss: "\u96F7\u7344\u93AE\u738B", accent: 8887039, ability: "armor", gold: 360, approach: ["\u5317\u96F7\u9698", "\u5357\u96F2\u88C2"], hint: "\u5148\u8B93\u5169\u8DEF\u5404\u6709\u8F38\u51FA\uFF0C\u518D\u5C07\u7832\u706B\u3001\u63A7\u5236\u53CA\u7834\u7532\u96C6\u4E2D\u5728\u96F7\u53F0\u3002", camera: { x: 3.5, y: 27, z: 30.2 } }
};
var HP_SCALE = [0.93, 0.96, 0.99, 1.01, 1.015, 1.02, 1.04];
function buildStage(id, chapter) {
  const t = THEMES[id];
  const routes = CAMPAIGN_LAYOUTS[id].lanes;
  const end = routes[0][routes[0].length - 1];
  const plan = waveBook[id];
  const waves = plan.map(([previewText, counterTower, counterLabel, ...spawns], wave) => {
    const badgeLanes = [...new Set(spawns.map((g) => g[3] ?? 0))].sort();
    return {
      wave: wave + 1,
      previewText,
      counterTower,
      counterLabel,
      laneBadges: badgeLanes.map((lane) => ({ kind: routes.length === 1 ? "main" : lane === 0 ? "east" : "west", label: t.approach[lane] ?? t.approach[0] })),
      clearBonus: wave === plan.length - 1 ? 0 : 48 + chapter * 6 + wave * 9,
      groups: spawns.map(([role, count, startAt, lane = 0, interval = 0.99, hpMult]) => ({
        role,
        count,
        startAt,
        lane,
        interval,
        delayBefore: 0,
        hpMult: hpMult ?? HP_SCALE[chapter] * (1 + Math.min(0.16, wave * 0.026))
      }))
    };
  });
  return {
    id,
    title: t.title,
    subtitle: t.subtitle,
    summary: t.summary,
    tag: `${t.label} \xB7 ${t.boss}`,
    startingGold: t.gold,
    maxCoreHp: 20,
    sockets: SOCKETS[id],
    waves,
    cameraTarget: { x: 0, y: 0.87, z: 0 },
    cameraOffset: t.camera,
    corePos: end,
    bossName: t.boss,
    bossAbility: t.ability,
    bossAccent: t.accent,
    readyHint: t.hint,
    openingTip: t.hint,
    victoryTitle: `${t.title} \xB7 \u91CD\u660E`,
    victorySubtitle: "BASTION DEFENDED",
    victoryDesc: `${t.boss}\u5DF2\u6557\uFF0C${t.title}\u5605\u71C8\u706B\u518D\u5EA6\u4EAE\u8D77\u3002`,
    defeatTitle: `${t.title} \xB7 \u5931\u5B88`,
    defeatSubtitle: "GATE FALLEN",
    defeatDesc: `\u91CD\u6574\u7BC9\u53F0\u5E03\u5C40\uFF0C\u518D\u8FD4\u56DE\u95DC\u53E3\u3002\u958B\u5C40\u63D0\u793A\uFF1A${t.hint}`
  };
}
var CAMPAIGN_STAGES = Object.fromEntries(
  CAMPAIGN_STAGE_ORDER.map((id, i) => [id, buildStage(id, i)])
);

// src/config.ts
var MAX_CORE_HP = 20;
var STARTING_GOLD = 180;
var SELL_REFUND_RATE = 0.7;
var TOWER_ORDER = ["arrow", "frost", "thunder", "blade", "bell", ...EXTRA_TOWER_ORDER];
var ENEMY_ORDER = ["scout", "shield", "mirror_shield", "swarm", "mist_beast", ...EXTRA_ENEMY_ORDER, "boss"];
var PATH_WAYPOINTS = [
  { x: -10.5, y: 1.4, z: -7.8 },
  { x: -3, y: 1.4, z: -7.8 },
  { x: 2.8, y: 1.05, z: -6.5 },
  { x: 4.2, y: 0.7, z: -2.5 },
  { x: -4.8, y: 0.7, z: -1.8 },
  { x: -6.5, y: 0.35, z: 3.2 },
  { x: 1.5, y: 0, z: 4.4 },
  { x: 8.8, y: 0, z: 4.4 }
];
var BUILD_SOCKETS = [
  { id: 0, x: -6.8, y: 1.4, z: -5.1, label: "\u5317\u5DBA\u54E8\u53F0" },
  { id: 1, x: -0.2, y: 1.4, z: -5.2, label: "\u96EA\u5761\u9AD8\u53F0" },
  { id: 2, x: 6.6, y: 0.7, z: -4.6, label: "\u6771\u5D16\u7BC9\u53F0" },
  { id: 3, x: 0.8, y: 0.7, z: 0.7, label: "\u4E2D\u5EAD\u8981\u885D" },
  { id: 4, x: -2.8, y: 0.7, z: -4.2, label: "\u5BD2\u8C37\u5167\u53F0" },
  { id: 5, x: -8.4, y: 0.7, z: 0.6, label: "\u897F\u5DBA\u8F49\u89D2" },
  { id: 6, x: -3.2, y: 0, z: 1.5, label: "\u4E0B\u5761\u77F3\u53F0" },
  { id: 7, x: 3.6, y: 0, z: 1.8, label: "\u9580\u524D\u885B\u53F0" },
  { id: 8, x: -1.2, y: 0, z: 7.1, label: "\u5357\u57A3\u671B\u53F0" }
];
var TOWERS = {
  ...EXTRA_TOWERS,
  arrow: {
    id: "arrow",
    title: "\u7A7F\u96F2\u7BAD\u6A13",
    shortRole: "\u901F\u5C04\u55AE\u9AD4 \u2022 \u514B\u5236\u65A5\u5019",
    counterTag: "\u524B\u65A5\u5019\uFF0F\u7834\u76FE\u5F8C\u96C6\u706B",
    accentColor: "#fcd34d",
    tiers: [
      {
        level: 1,
        name: "\u7A7F\u96F2\u7BAD\u6A13",
        cost: 70,
        desc: "\u9AD8\u5C04\u901F\u55AE\u9AD4\u5F29\u7BAD\uFF0C\u5C0D\u75BE\u884C\u65A5\u5019\u9020\u6210\u984D\u5916 35% \u50B7\u5BB3\uFF1B\u9996\u6CE2\u958B\u5C40\u9996\u9078\u3002",
        range: 5.6,
        cooldown: 0.52,
        damage: 22
      },
      {
        level: 2,
        name: "\u96D9\u5F26\u9023\u5F29",
        cost: 65,
        desc: "\u9285\u88FD\u96D9\u5F13\u5C04\u901F\u63D0\u5347\uFF0C\u5C04\u7A0B\u64F4\u5927\u4E26\u52A0\u639B\u6696\u71C8\u3002",
        range: 6.3,
        cooldown: 0.42,
        damage: 34
      },
      {
        level: 3,
        name: "\u9F8D\u541F\u91CD\u5F29",
        cost: 110,
        desc: "\u6731\u91D1\u91CD\u6A13\u9748\u7BAD\uFF0C\u7834\u7532\u4F7F\u76EE\u6A19\u53D7\u64CA\u50B7\u5BB3 +15%\uFF08\u4E0D\u758A\u52A0\uFF09\u3002",
        range: 7.2,
        cooldown: 0.33,
        damage: 52,
        armorBreak: 0.15,
        armorBreakDuration: 2.2
      }
    ]
  },
  frost: {
    id: "frost",
    title: "\u971C\u71C8\u5854",
    shortRole: "\u7BC4\u570D\u7DE9\u901F \u2022 \u63A7\u5834\u8F14\u52A9",
    counterTag: "\u524B\u9727\u7FBD\u7378\u885D\u523A\uFF0F\u7FA4\u602A\u7DE9\u901F",
    accentColor: "#67e8f9",
    tiers: [
      {
        level: 1,
        name: "\u971C\u71C8\u5854",
        cost: 85,
        desc: "\u91CB\u653E\u5BD2\u971C\u8108\u885D\uFF0C\u6E1B\u901F\u7BC4\u570D\u5167\u6575\u8ECD 38% \u5229\u65BC\u96C6\u706B\u3002",
        range: 4.6,
        cooldown: 1.1,
        damage: 10,
        slowPct: 0.38,
        slowDuration: 2.4
      },
      {
        level: 2,
        name: "\u5BD2\u74B0\u51B0\u71C8",
        cost: 75,
        desc: "\u61F8\u6D6E\u51B0\u74B0\u64F4\u5F35\u51CD\u57DF\uFF0C\u6E1B\u901F\u5F37\u5316\u81F3 48%\u3002",
        range: 5.3,
        cooldown: 0.95,
        damage: 18,
        slowPct: 0.48,
        slowDuration: 2.8
      },
      {
        level: 3,
        name: "\u96EA\u84EE\u7384\u5854",
        cost: 120,
        desc: "\u96D9\u74B0\u971C\u84EE\u91CD\u7DE9 56%\uFF0C\u4E26\u4F7F\u53D7\u51CD\u6575\u8ECD\u627F\u53D7\u50B7\u5BB3 +25%\u3002",
        range: 6.1,
        cooldown: 0.85,
        damage: 28,
        slowPct: 0.56,
        slowDuration: 3.2,
        frostVuln: 0.25
      }
    ]
  },
  thunder: {
    id: "thunder",
    title: "\u843D\u96F7\u53F0",
    shortRole: "\u9023\u9396\u96F7\u64CA \u2022 \u514B\u5236\u7FA4\u602A",
    counterTag: "\u524B\u5BD2\u971C\u7FA4\u87F2\uFF0F\u7384\u9435\u76FE\u885B",
    accentColor: "#c4b5fd",
    tiers: [
      {
        level: 1,
        name: "\u843D\u96F7\u53F0",
        cost: 110,
        desc: "\u559A\u8D77\u6700\u591A 3 \u6B21\u9023\u9396\u96F7\u5F27\uFF0C\u64C5\u9577\u6E05\u527F\u87F2\u7FA4\u8207\u76FE\u885B\u3002",
        range: 5.2,
        cooldown: 1.35,
        damage: 32,
        chainCount: 3,
        chainFalloff: 0.8,
        chainRadius: 3.4
      },
      {
        level: 2,
        name: "\u4E09\u67F1\u5F15\u96F7",
        cost: 90,
        desc: "\u4E09\u67F1\u9285\u89D2\u589E\u5E45\u96F7\u58D3\uFF0C\u5F48\u5C04\u81F3 4 \u500B\u76EE\u6A19\u4E26\u63D0\u5347\u50B7\u5BB3\u3002",
        range: 5.8,
        cooldown: 1.15,
        damage: 48,
        chainCount: 4,
        chainFalloff: 0.85,
        chainRadius: 3.8
      },
      {
        level: 3,
        name: "\u4E5D\u9704\u5929\u96F7\u53F0",
        cost: 140,
        desc: "\u56DB\u9F8D\u91D1\u67F1\u5288\u843D 6 \u9023\u5929\u96F7\uFF0C\u4E26\u9644\u5E36\u77ED\u66AB\u9EBB\u75FA\u5B9A\u8EAB\u3002",
        range: 6.5,
        cooldown: 0.95,
        damage: 72,
        chainCount: 6,
        chainFalloff: 0.88,
        chainRadius: 4.2,
        stunDuration: 0.22
      }
    ]
  },
  blade: {
    id: "blade",
    title: "\u65CB\u5203\u6A5F\u95DC",
    shortRole: "\u77ED\u8DDD\u7834\u7532\u8F14\u52A9 \u2022 \u524B\u76FE\u885B\uFF0F\u91CD\u7532",
    counterTag: "\u7834\u7532\u8F14\u52A9 \u2022 \u524B\u93E1\u76FE\u885B\uFF0F\u76FE\u885B",
    accentColor: "#fb923c",
    tiers: [
      {
        level: 1,
        name: "\u65CB\u5203\u6A5F\u95DC",
        cost: 80,
        desc: "\u77ED\u8DDD\u7834\u7532\u8F14\u52A9\u5854\uFF0C\u65BD\u52A0\u300C\u7834\u7532\u300D+25% \u6613\u50B7\u4E26\u74E6\u89E3\u76FE\u885B\u6E1B\u50B7\uFF1B\u9700\u642D\u914D\u7BAD\u6A13\u6216\u843D\u96F7\u6536\u5272\uFF08\u55AE\u9760\u65CB\u5203\u8207\u9CF4\u9418\u96E3\u64CB\u9996\u6CE2\u65A5\u5019\uFF09\u3002",
        range: 3.2,
        cooldown: 0.88,
        damage: 16,
        armorBreak: 0.25,
        armorBreakDuration: 3.4
      },
      {
        level: 2,
        name: "\u96D9\u8F2A\u7D5E\u5203",
        cost: 75,
        desc: "\u96D9\u5C64\u9006\u8F49\u6708\u5203\u64F4\u5927\u65AC\u8DDD\u81F3 3.5\uFF0C\u7834\u7532\u6613\u50B7\u5F37\u5316\u81F3 +30%\uFF08\u5237\u65B0\u4E0D\u758A\u52A0\uFF09\u3002",
        range: 3.5,
        cooldown: 0.76,
        damage: 24,
        armorBreak: 0.3,
        armorBreakDuration: 3.8
      },
      {
        level: 3,
        name: "\u7834\u7532\u5929\u6A5F\u8F2A",
        cost: 115,
        desc: "\u56DB\u5203\u96D9\u8F2A\u9AD8\u983B\u7D5E\u6BBA\uFF0C\u7834\u7532\u6613\u50B7\u63D0\u5347\u81F3 +38%\uFF0C\u91CD\u5275\u91CD\u7532\u8207\u93E1\u76FE\uFF08\u4E0D\u758A\u52A0\uFF09\u3002",
        range: 3.9,
        cooldown: 0.66,
        damage: 34,
        armorBreak: 0.38,
        armorBreakDuration: 4.2
      }
    ]
  },
  bell: {
    id: "bell",
    title: "\u9CF4\u9418\u81FA",
    shortRole: "\u5B9A\u6642\u9F13\u821E \u2022 \u9130\u5854\u63D0\u901F +15%",
    counterTag: "\u8F14\u52A9\u9130\u5854 +15% \u653B\u901F\uFF08\u4E0D\u758A\u52A0\uFF09",
    accentColor: "#fbbf24",
    tiers: [
      {
        level: 1,
        name: "\u9CF4\u9418\u81FA",
        cost: 95,
        desc: "\u6BCF 5.0s \u9CF4\u97FF\u9285\u9418\uFF0C\u4F7F 4.4 \u7BC4\u570D\u5167\u653B\u64CA\u5854\u653B\u901F +15% \u6301\u7E8C 3.2s\uFF08\u4E0D\u758A\u52A0\uFF0C\u9700\u5148\u6709\u4E3B\u8F38\u51FA\u5854\u518D\u914D\u5408\u5EFA\u9020\uFF09\u3002",
        range: 4.4,
        cooldown: 5,
        damage: 0,
        buffRatePct: 0.15,
        buffDuration: 3.2
      },
      {
        level: 2,
        name: "\u91D1\u9298\u9418\u6A13",
        cost: 80,
        desc: "\u91CD\u7C37\u9418\u6A13\u64F4\u5927\u9F13\u821E\u7BC4\u570D\u81F3 5.2\uFF0C\u6BCF 4.6s \u9CF4\u9418\u63D0\u4F9B 3.8s +15% \u653B\u901F\uFF08\u4E0D\u758A\u52A0\uFF09\u3002",
        range: 5.2,
        cooldown: 4.6,
        damage: 0,
        buffRatePct: 0.15,
        buffDuration: 3.8
      },
      {
        level: 3,
        name: "\u9707\u9704\u5DE8\u9418\u81FA",
        cost: 120,
        desc: "\u5B8F\u9418\u8986\u84CB\u5EE3\u57DF 6.0\uFF0C\u6BCF 4.2s \u9CF4\u9418\u6301\u7E8C 4.1s\uFF08\u8FD1\u5E38\u99D0 +15% \u653B\u901F\uFF0C\u4E0D\u758A\u52A0\uFF09\u3002",
        range: 6,
        cooldown: 4.2,
        damage: 0,
        buffRatePct: 0.15,
        buffDuration: 4.1
      }
    ]
  }
};
var ENEMIES = {
  ...EXTRA_ENEMIES,
  scout: {
    role: "scout",
    name: "\u75BE\u5F71\u65A5\u5019",
    shortTag: "\u9AD8\u901F\u8F15\u7532 \u2022 \u5F31\u9EDE\uFF1A\u7A7F\u96F2\u7BAD\u6A13",
    guideDesc: "\u79FB\u52D5\u8FC5\u901F\u3001\u8840\u91CF\u504F\u4F4E\uFF0C\u53D7\u7A7F\u96F2\u7BAD\u6A13\u984D\u5916 35% \u50B7\u5BB3\uFF1B\u9996\u6CE2\u5207\u8A18\u5148\u9020\u7BAD\u6A13\u61C9\u5C0D\u3002",
    baseHp: 52,
    speed: 3.55,
    gold: 10,
    coreDamage: 1,
    arrowMult: 1.35,
    thunderMult: 1,
    bladeMult: 1
  },
  shield: {
    role: "shield",
    name: "\u7384\u9435\u76FE\u885B",
    shortTag: "\u91CD\u7532\u76FE\u5175 \u2022 \u5F31\u9EDE\uFF1A\u65CB\u5203\u7834\u7532\uFF0F\u843D\u96F7",
    guideDesc: "\u539A\u91CD\u93A7\u7532\u6E1B\u514D\u7BAD\u77E2\u50B7\u5BB3\uFF0C\u5B9C\u7528\u843D\u96F7\u53F0\u6216\u65CB\u5203\u6A5F\u95DC\u7834\u7532\u3002",
    baseHp: 185,
    speed: 1.6,
    gold: 18,
    coreDamage: 2,
    arrowMult: 0.65,
    thunderMult: 1.2,
    bladeMult: 1.15
  },
  mirror_shield: {
    role: "mirror_shield",
    name: "\u93E1\u76FE\u885B",
    shortTag: "\u6301\u93E1\u6297\u7BAD \u2022 \u5F31\u9EDE\uFF1A\u65CB\u5203\u7834\u7532\uFF0F\u5782\u76FE\u7834\u7DBB",
    guideDesc: "\u8209\u76FE\u6642\u5927\u5E45\u62B5\u79A6\u6B63\u9762\u7BAD\u77E2\u8207\u96F7\u5F27\uFF0C\u4F46\u6703\u9031\u671F\u6027\u5782\u76FE\u63DB\u6C23\u9732\u51FA\u7834\u7DBB\uFF1B\u6216\u4EE5\u65CB\u5203\u6A5F\u95DC\u76F4\u63A5\u65BD\u52A0\u300C\u7834\u7532\u300D\u74E6\u89E3\u8B77\u76FE\u3002",
    baseHp: 195,
    speed: 1.52,
    gold: 22,
    coreDamage: 2,
    arrowMult: 0.38,
    thunderMult: 0.78,
    bladeMult: 1.2
  },
  swarm: {
    role: "swarm",
    name: "\u5BD2\u971C\u7FA4\u87F2",
    shortTag: "\u5BC6\u96C6\u87F2\u7FA4 \u2022 \u5F31\u9EDE\uFF1A\u843D\u96F7\uFF0F\u971C\u71C8\uFF0F\u65CB\u5203",
    guideDesc: "\u6210\u7FA4\u7D50\u968A\u6E67\u5165\uFF0C\u55AE\u9AD4\u8840\u8584\uFF0C\u61FC\u6015\u9023\u9396\u96F7\u64CA\u8207\u7BC4\u570D\u65AC\u64CA\u3002",
    baseHp: 28,
    speed: 3.05,
    gold: 5,
    coreDamage: 1,
    arrowMult: 1,
    thunderMult: 1.25,
    bladeMult: 1.1
  },
  mist_beast: {
    role: "mist_beast",
    name: "\u9727\u7FBD\u7378",
    shortTag: "\u904E\u5F4E\u7A81\u9032 \u2022 \u5F31\u9EDE\uFF1A\u971C\u71C8\u7DE9\u901F\uFF0F\u96C6\u706B",
    guideDesc: "\u56DB\u8DB3\u96EA\u7378\uFF0C\u904E\u5F4E\u5F8C\u6703\u77ED\u66AB\u4F0F\u8EAB\u84C4\u529B\u4E26\u52A0\u901F\u885D\u523A\uFF1B\u53EF\u6B63\u5E38\u88AB\u5730\u9762\u5854\u9396\u5B9A\u8207\u971C\u71C8\u5854\u7DE9\u901F\u3002",
    baseHp: 135,
    speed: 2.35,
    gold: 16,
    coreDamage: 2,
    arrowMult: 1,
    thunderMult: 1,
    bladeMult: 1
  },
  boss: {
    role: "boss",
    name: "\u971C\u5CA9\u5DE8\u50CF",
    shortTag: "\u9996\u9818\u5DE8\u7378 \u2022 \u7D50\u76FE\u6E1B\u50B7\u5F8C\u9032\u5165\u7834\u9632\u6613\u50B7",
    guideDesc: "\u84C4\u529B\u7D50\u76FE\u671F\u9593\u6E1B\u50B7\u4E26\u7DE9\u901F\u9130\u8FD1\u9632\u79A6\u5854\uFF0C\u8B77\u76FE\u7D50\u675F\u5F8C\u9032\u5165\u6838\u5FC3\u7834\u9632\u6613\u50B7\u671F\uFF0C\u52D9\u5FC5\u6293\u7DCA\u96C6\u706B\uFF08\u7D05\u6885\u53E4\u95DC\u7531\u7D05\u7FBD\u93AE\u95DC\u8005\u93AE\u5B88\uFF09\u3002",
    baseHp: 2400,
    speed: 1.05,
    gold: 150,
    coreDamage: 10,
    arrowMult: 1,
    thunderMult: 1,
    bladeMult: 1
  }
};
var WAVES = [
  {
    wave: 1,
    previewText: "\u65A5\u5019 \xD710",
    laneBadges: [{ kind: "main", label: "\u96EA\u5C71\u4E3B\u9053" }],
    counterTower: "arrow",
    counterLabel: "\u7A7F\u96F2\u7BAD\u6A13\u901F\u5C04\uFF08\u52FF\u55AE\u9760\u9CF4\u9418\uFF0B\u65CB\u5203\uFF09",
    clearBonus: 45,
    groups: [{ role: "scout", count: 10, interval: 0.95, delayBefore: 0, hpMult: 1 }]
  },
  {
    wave: 2,
    previewText: "\u65A5\u5019 \xD78 \u2022 \u76FE\u885B \xD74",
    laneBadges: [{ kind: "main", label: "\u96EA\u5C71\u4E3B\u9053" }],
    counterTower: "thunder",
    counterLabel: "\u843D\u96F7\uFF0F\u65CB\u5203\u7834\u7532",
    clearBonus: 55,
    groups: [
      { role: "scout", count: 8, interval: 0.85, delayBefore: 0, hpMult: 1.08 },
      { role: "shield", count: 4, interval: 1.6, delayBefore: 1.2, hpMult: 1 }
    ]
  },
  {
    wave: 3,
    previewText: "\u7FA4\u87F2 \xD716 \u2022 \u65A5\u5019 \xD76",
    laneBadges: [{ kind: "main", label: "\u96EA\u5C71\u4E3B\u9053" }],
    counterTower: "thunder",
    counterLabel: "\u843D\u96F7\u6E05\u7FA4",
    clearBonus: 65,
    groups: [
      { role: "swarm", count: 8, interval: 0.36, delayBefore: 0, hpMult: 1 },
      { role: "scout", count: 6, interval: 0.75, delayBefore: 1.5, hpMult: 1.15 },
      { role: "swarm", count: 8, interval: 0.36, delayBefore: 1.2, hpMult: 1.05 }
    ]
  },
  {
    wave: 4,
    previewText: "\u93E1\u76FE\u885B \xD72 \u2022 \u76FE\u885B \xD74 \u2022 \u7FA4\u87F2 \xD712",
    laneBadges: [{ kind: "main", label: "\u96EA\u5C71\u4E3B\u9053" }],
    counterTower: "blade",
    counterLabel: "\u65CB\u5203\u7834\u7532\u8F14\u52A9",
    clearBonus: 75,
    groups: [
      { role: "shield", count: 4, interval: 1.35, delayBefore: 0, hpMult: 1.12 },
      { role: "mirror_shield", count: 2, interval: 1.5, delayBefore: 0.8, hpMult: 1.05 },
      { role: "swarm", count: 12, interval: 0.34, delayBefore: 1, hpMult: 1.1 },
      { role: "scout", count: 6, interval: 0.65, delayBefore: 1, hpMult: 1.2 }
    ]
  },
  {
    wave: 5,
    previewText: "\u9727\u7FBD\u7378 \xD73 \u2022 \u93E1\u76FE\u885B \xD73 \u2022 \u76FE\u885B \xD75",
    laneBadges: [{ kind: "main", label: "\u96EA\u5C71\u4E3B\u9053" }],
    counterTower: "frost",
    counterLabel: "\u971C\u71C8\u7DE9\u901F\u6291\u885D",
    clearBonus: 90,
    groups: [
      { role: "scout", count: 10, interval: 0.58, delayBefore: 0, hpMult: 1.28 },
      { role: "mirror_shield", count: 3, interval: 1.35, delayBefore: 0.8, hpMult: 1.15 },
      { role: "shield", count: 5, interval: 1.2, delayBefore: 0.8, hpMult: 1.22 },
      { role: "mist_beast", count: 3, interval: 1.4, delayBefore: 1, hpMult: 1.1 },
      { role: "swarm", count: 10, interval: 0.32, delayBefore: 1, hpMult: 1.18 }
    ]
  },
  {
    wave: 6,
    previewText: "\u9727\u7FBD\u7378 \xD74 \u2022 \u93E1\u76FE\u885B \xD74 \u2022 \u7FA4\u87F2 \xD720",
    laneBadges: [{ kind: "main", label: "\u96EA\u5C71\u4E3B\u9053" }],
    counterTower: "thunder",
    counterLabel: "\u843D\u96F7\uFF0B\u971C\u71C8\u63A7\u5834",
    clearBonus: 105,
    groups: [
      { role: "swarm", count: 10, interval: 0.3, delayBefore: 0, hpMult: 1.25 },
      { role: "mirror_shield", count: 4, interval: 1.2, delayBefore: 0.8, hpMult: 1.25 },
      { role: "shield", count: 6, interval: 1.1, delayBefore: 0.8, hpMult: 1.32 },
      { role: "mist_beast", count: 4, interval: 1.25, delayBefore: 0.8, hpMult: 1.22 },
      { role: "swarm", count: 10, interval: 0.28, delayBefore: 0.8, hpMult: 1.28 },
      { role: "scout", count: 8, interval: 0.55, delayBefore: 0.8, hpMult: 1.35 }
    ]
  },
  {
    wave: 7,
    previewText: "\u93E1\u76FE\u885B \xD75 \u2022 \u9727\u7FBD\u7378 \xD75 \u2022 \u76FE\u885B \xD79",
    laneBadges: [{ kind: "main", label: "\u96EA\u5C71\u4E3B\u9053" }],
    counterTower: "bell",
    counterLabel: "\u9CF4\u9418\u63D0\u901F\uFF0B\u65CB\u5203\u7834\u7532",
    clearBonus: 125,
    groups: [
      { role: "shield", count: 5, interval: 1, delayBefore: 0, hpMult: 1.42 },
      { role: "mirror_shield", count: 5, interval: 1.1, delayBefore: 0.7, hpMult: 1.35 },
      { role: "mist_beast", count: 5, interval: 1.15, delayBefore: 0.8, hpMult: 1.32 },
      { role: "scout", count: 14, interval: 0.48, delayBefore: 0.8, hpMult: 1.45 },
      { role: "swarm", count: 18, interval: 0.26, delayBefore: 0.8, hpMult: 1.35 },
      { role: "shield", count: 4, interval: 0.95, delayBefore: 1, hpMult: 1.48 }
    ]
  },
  {
    wave: 8,
    previewText: "\u971C\u5CA9\u5DE8\u50CF\uFF08\u9996\u9818\uFF09\u2022 \u93E1\u76FE\uFF0F\u9727\u7FBD\u8B77\u885B",
    laneBadges: [{ kind: "main", label: "\u96EA\u5C71\u4E3B\u9053" }],
    counterTower: "arrow",
    counterLabel: "\u7834\u9632\u671F\u7BAD\u6A13\uFF0B\u843D\u96F7\u96C6\u706B",
    clearBonus: 0,
    groups: [
      { role: "mirror_shield", count: 2, interval: 1.2, delayBefore: 0, hpMult: 1.4 },
      { role: "shield", count: 2, interval: 1.1, delayBefore: 0.6, hpMult: 1.5 },
      { role: "boss", count: 1, interval: 1, delayBefore: 1.4, hpMult: 1 },
      { role: "mist_beast", count: 4, interval: 1.3, delayBefore: 1.6, hpMult: 1.35 },
      { role: "swarm", count: 14, interval: 0.3, delayBefore: 1.8, hpMult: 1.45 },
      { role: "scout", count: 8, interval: 0.55, delayBefore: 1.5, hpMult: 1.55 }
    ]
  }
];
var LAKE_MERGE_POINT = { x: 2.8, y: 0.52, z: 0.4 };
var LAKE_NORTH_PRE_WAYPOINTS = [
  { x: -11.2, y: 0.52, z: -7.2 },
  { x: -6.8, y: 0.52, z: -7.2 },
  { x: -2.5, y: 0.52, z: -6.4 },
  { x: 0.7, y: 0.52, z: -2.5 },
  LAKE_MERGE_POINT
];
var LAKE_SOUTH_PRE_WAYPOINTS = [
  { x: -11.2, y: 0.52, z: 4.8 },
  { x: -6.8, y: 0.52, z: 5.8 },
  { x: -2.5, y: 0.52, z: 5.8 },
  { x: 0.7, y: 0.52, z: 3.3 },
  LAKE_MERGE_POINT
];
var LAKE_POST_WAYPOINTS = [
  LAKE_MERGE_POINT,
  { x: 6.4, y: 0.52, z: 2 },
  { x: 9.8, y: 0.52, z: 3.6 }
];
var LAKE_SOCKETS = [
  // North-lane exclusive sockets (cannot reach South lane)
  { id: 0, x: -8, y: 0.52, z: -4.6, label: "\u5317\u5CB8\u6A4B\u982D (\u5317\u8DEF)" },
  { id: 1, x: -3, y: 0.52, z: -8.8, label: "\u5317\u68E7\u66F2\u58A9 (\u5317\u8DEF)" },
  { id: 2, x: -1.4, y: 0.52, z: -4.1, label: "\u7FE0\u5DBC\u5317\u54E8 (\u5317\u8DEF)" },
  // South-lane exclusive sockets (cannot reach North lane)
  { id: 3, x: -8, y: 0.52, z: 2.3, label: "\u5357\u6C40\u6A4B\u982D (\u5357\u8DEF)" },
  { id: 4, x: -3, y: 0.52, z: 8.2, label: "\u5357\u68E7\u6708\u58A9 (\u5357\u8DEF)" },
  { id: 5, x: -1.4, y: 0.52, z: 5, label: "\u5BD2\u6C40\u5357\u54E8 (\u5357\u8DEF)" },
  // Two shared-coverage sockets near the merge pavilion (cover both lanes / merged choke)
  { id: 6, x: 0.1, y: 0.52, z: 0.3, label: "\u532F\u6D41\u524D\u6A1E (\u96D9\u8DEF\u5171\u7528)" },
  { id: 7, x: 5.8, y: 0.52, z: -0.3, label: "\u6C34\u69AD\u5F8C\u885B (\u96D9\u8DEF\u5171\u7528)" }
];
var LAKE_WAVES = [
  {
    wave: 1,
    previewText: "\u5317\u8DEF\u8A66\u63A2\uFF1A\u65A5\u5019 \xD78",
    laneBadges: [{ kind: "north", label: "\u5317\u6A4B\u4F86\u8972" }],
    counterTower: "arrow",
    counterLabel: "\u7A7F\u96F2\u7BAD\u6A13\u901F\u5C04\uFF08\u52FF\u55AE\u9760\u9CF4\u9418\uFF0B\u65CB\u5203\uFF09",
    clearBonus: 60,
    groups: [
      { role: "scout", count: 8, interval: 0.95, delayBefore: 0, hpMult: 1, lane: 0, startAt: 0 }
    ]
  },
  {
    wave: 2,
    previewText: "\u5357\u8DEF\u7834\u6D6A\uFF1A\u93E1\u76FE\u885B \xD71 \u2022 \u76FE\u885B \xD72 \u2022 \u65A5\u5019 \xD76",
    laneBadges: [{ kind: "south", label: "\u5357\u6A4B\u4F86\u8972" }],
    counterTower: "blade",
    counterLabel: "\u65CB\u5203\u7834\u7532\u8F14\u52A9",
    clearBonus: 75,
    groups: [
      { role: "shield", count: 2, interval: 1.45, delayBefore: 0, hpMult: 1, lane: 1, startAt: 0 },
      { role: "mirror_shield", count: 1, interval: 1.5, delayBefore: 0, hpMult: 1, lane: 1, startAt: 3.1 },
      { role: "scout", count: 6, interval: 0.85, delayBefore: 0, hpMult: 1.05, lane: 1, startAt: 4.5 }
    ]
  },
  {
    wave: 3,
    previewText: "\u96D9\u6A4B\u9F4A\u9032\uFF1A\u7FA4\u87F2 \xD716 \u2022 \u93E1\u76FE\u885B \xD72",
    laneBadges: [{ kind: "dual", label: "\u5357\u5317\u96D9\u6A4B" }],
    counterTower: "thunder",
    counterLabel: "\u843D\u96F7\u6E05\u7FA4\uFF0B\u532F\u6D41\u5B88\u5099",
    clearBonus: 85,
    groups: [
      { role: "swarm", count: 8, interval: 0.42, delayBefore: 0, hpMult: 1, lane: 0, startAt: 0 },
      { role: "swarm", count: 8, interval: 0.42, delayBefore: 0, hpMult: 1, lane: 1, startAt: 0 },
      { role: "scout", count: 5, interval: 0.72, delayBefore: 0, hpMult: 1.12, lane: 0, startAt: 3.8 },
      { role: "mirror_shield", count: 2, interval: 1.55, delayBefore: 0, hpMult: 1.05, lane: 1, startAt: 3.8 },
      { role: "shield", count: 1, interval: 1.4, delayBefore: 0, hpMult: 1.08, lane: 1, startAt: 6.8 }
    ]
  },
  {
    wave: 4,
    previewText: "\u5357\u5317\u8F2A\u653B\uFF1A\u9727\u7FBD\u7378 \xD74 \u2022 \u93E1\u76FE\u885B \xD72",
    laneBadges: [{ kind: "dual", label: "\u5357\u5317\u8F2A\u653B" }],
    counterTower: "frost",
    counterLabel: "\u971C\u71C8\u7DE9\u901F\u6291\u885D",
    clearBonus: 95,
    groups: [
      { role: "shield", count: 2, interval: 1.2, delayBefore: 0, hpMult: 1.15, lane: 1, startAt: 0 },
      { role: "mirror_shield", count: 2, interval: 1.4, delayBefore: 0, hpMult: 1.12, lane: 1, startAt: 2.5 },
      { role: "swarm", count: 8, interval: 0.36, delayBefore: 0, hpMult: 1.12, lane: 1, startAt: 4 },
      { role: "mist_beast", count: 2, interval: 1.35, delayBefore: 0, hpMult: 1.08, lane: 0, startAt: 4.8 },
      { role: "scout", count: 6, interval: 0.62, delayBefore: 0, hpMult: 1.2, lane: 0, startAt: 7.4 },
      { role: "shield", count: 2, interval: 1.25, delayBefore: 0, hpMult: 1.18, lane: 0, startAt: 9.2 },
      { role: "mist_beast", count: 2, interval: 1.3, delayBefore: 0, hpMult: 1.12, lane: 1, startAt: 10.6 }
    ]
  },
  {
    wave: 5,
    previewText: "\u93E1\u6E56\u6C7A\u6230\uFF1A\u96D9\u8DEF\u7E3D\u653B \u2022 \u93E1\u76FE \xD74 \u2022 \u9727\u7FBD \xD74",
    laneBadges: [{ kind: "dual", label: "\u96D9\u6A4B\u7E3D\u653B" }],
    counterTower: "bell",
    counterLabel: "\u9CF4\u9418\uFF0B\u65CB\u5203\uFF0B\u6C34\u69AD\u96C6\u706B",
    clearBonus: 0,
    groups: [
      { role: "shield", count: 2, interval: 1.2, delayBefore: 0, hpMult: 1.28, lane: 0, startAt: 0 },
      { role: "shield", count: 2, interval: 1.2, delayBefore: 0, hpMult: 1.28, lane: 1, startAt: 0.3 },
      { role: "mirror_shield", count: 2, interval: 1.35, delayBefore: 0, hpMult: 1.22, lane: 0, startAt: 2.6 },
      { role: "mirror_shield", count: 2, interval: 1.35, delayBefore: 0, hpMult: 1.22, lane: 1, startAt: 2.9 },
      { role: "swarm", count: 10, interval: 0.32, delayBefore: 0, hpMult: 1.24, lane: 0, startAt: 5.5 },
      { role: "swarm", count: 10, interval: 0.32, delayBefore: 0, hpMult: 1.24, lane: 1, startAt: 5.8 },
      { role: "mist_beast", count: 2, interval: 1.25, delayBefore: 0, hpMult: 1.22, lane: 0, startAt: 9.2 },
      { role: "mist_beast", count: 2, interval: 1.25, delayBefore: 0, hpMult: 1.22, lane: 1, startAt: 9.5 },
      { role: "scout", count: 6, interval: 0.5, delayBefore: 0, hpMult: 1.32, lane: 0, startAt: 12 },
      { role: "scout", count: 6, interval: 0.5, delayBefore: 0, hpMult: 1.32, lane: 1, startAt: 12.3 }
    ]
  }
];
var PASS_MERGE_POINT = { x: 6.2, y: 0.14, z: 2.6 };
var PASS_EAST_PRE_WAYPOINTS = [
  { x: -2.2, y: 2.35, z: -8.6 },
  // Upper Northern Pass Arch
  { x: 4.4, y: 1.92, z: -8 },
  // Upper Terrace Step
  { x: 7.8, y: 1.48, z: -5.2 },
  // First Dry-Stone Watch Pocket (東上石甕)
  { x: 2.2, y: 1.08, z: -3 },
  // Mid Courtyard Stepped Ramp
  { x: -1.8, y: 0.72, z: 0.5 },
  // Second Dry-Stone Watch Pocket (中庭石甕)
  { x: 3.6, y: 0.28, z: 2.4 },
  // Lower Courtyard Stair Landing
  PASS_MERGE_POINT
];
var PASS_WEST_PRE_WAYPOINTS = [
  { x: -10.8, y: 0.96, z: 5.2 },
  // Western Ravine Archway (marked visually before W3)
  { x: -5.4, y: 0.56, z: 6.4 },
  // Narrow Sunken Gorge Bend
  { x: 1.6, y: 0.24, z: 5.5 },
  // Gorge Exit Ramp
  PASS_MERGE_POINT
];
var PASS_POST_WAYPOINTS = [
  PASS_MERGE_POINT,
  { x: 10.2, y: 0, z: 2.6 }
];
var PASS_SOCKETS = [
  // Eastern Front upper scout path & watch pocket sockets
  { id: 0, x: 1.6, y: 1.85, z: -5.8, label: "\u6771\u95DC\u521D\u671B\u53F0 (\u6771\u6B63\u9053)" },
  { id: 1, x: 5.8, y: 1.48, z: -2.1, label: "\u4E0A\u7515\u77F3\u53F0 (\u6771\u6B63\u9053)" },
  { id: 2, x: -2.8, y: 1.12, z: -2.6, label: "\u6885\u5F71\u8F49\u89D2\u53F0 (\u6771\u6B63\u9053)" },
  { id: 3, x: 0.6, y: 0.76, z: 2.3, label: "\u4E8C\u7515\u5167\u5EAD\u53F0 (\u4E2D\u6A1E)" },
  // Separate Western Ravine flank response sockets (on north lip so zero occlusion)
  { id: 4, x: -7.8, y: 0.96, z: 2.8, label: "\u897F\u5CFD\u4F0F\u5175\u53F0 (\u897F\u5CFD\u9053)" },
  { id: 5, x: -3.2, y: 0.66, z: 4.1, label: "\u897F\u5D16\u65B7\u5F8C\u53F0 (\u897F\u5CFD\u9053)" },
  // Late shared positions near merge & tall cinnabar gate
  { id: 6, x: 4.4, y: 0.36, z: -0.2, label: "\u5408\u6D41\u93AE\u77F3\u53F0 (\u5408\u6D41\u524D)" },
  { id: 7, x: 7.4, y: 0.24, z: 0.2, label: "\u6731\u9580\u5317\u885B\u53F0 (\u5408\u6D41\u5F8C)" },
  { id: 8, x: 6.4, y: 0.22, z: 5.9, label: "\u6731\u9580\u5357\u8B77\u53F0 (\u5408\u6D41\u5F8C)" }
];
var PASS_WAVES = [
  {
    wave: 1,
    previewText: "\u6771\u968E\u65A5\u5019 \xD79\uFF08\u897F\u5CFD\u7B2C3\u6CE2\u958B\u555F\uFF09",
    laneBadges: [{ kind: "east", label: "\u6771\u968E\u6B63\u9053" }],
    counterTower: "arrow",
    counterLabel: "\u7A7F\u96F2\u7BAD\u6A13\u901F\u5C04\uFF08\u52FF\u55AE\u9760\u9CF4\u9418\uFF0B\u65CB\u5203\uFF09",
    clearBonus: 60,
    groups: [
      { role: "scout", count: 9, interval: 1, delayBefore: 0, hpMult: 1, lane: 0, startAt: 0 }
    ]
  },
  {
    wave: 2,
    previewText: "\u6771\u968E\u91CD\u7532\uFF1A\u76FE\u885B \xD73 \u2022 \u93E1\u76FE \xD71 \u2022 \u65A5\u5019 \xD75",
    laneBadges: [{ kind: "east", label: "\u6771\u968E\u6B63\u9053" }],
    counterTower: "blade",
    counterLabel: "\u65CB\u5203\u7834\u7532\uFF0F\u843D\u96F7\uFF08\u4E0B\u6CE2\u897F\u5CFD\u555F\u52D5\uFF01\uFF09",
    clearBonus: 75,
    groups: [
      { role: "shield", count: 3, interval: 1.45, delayBefore: 0, hpMult: 1, lane: 0, startAt: 0 },
      { role: "mirror_shield", count: 1, interval: 1.5, delayBefore: 0, hpMult: 1, lane: 0, startAt: 4.6 },
      { role: "scout", count: 5, interval: 0.85, delayBefore: 0, hpMult: 1.06, lane: 0, startAt: 6.4 }
    ]
  },
  {
    wave: 3,
    previewText: "\u897F\u5CFD\u958B\u555F\uFF1A\u65A5\u5019 \xD76\u30FB\u9727\u7FBD \xD72 \uFF0B \u6771\u968E\u7FA4\u87F2 \xD78",
    laneBadges: [
      { kind: "west", label: "\u897F\u5CFD\u5947\u8972\u555F\u52D5" },
      { kind: "east", label: "\u6771\u968E\u727D\u5236" }
    ],
    counterTower: "frost",
    counterLabel: "\u897F\u5CFD\u7BAD\u6A13\uFF0B\u971C\u71C8\u7DE9\u901F",
    clearBonus: 85,
    groups: [
      { role: "scout", count: 6, interval: 0.95, delayBefore: 0, hpMult: 1.05, lane: 1, startAt: 0 },
      { role: "swarm", count: 8, interval: 0.42, delayBefore: 0, hpMult: 1, lane: 0, startAt: 1.6 },
      { role: "mist_beast", count: 2, interval: 1.5, delayBefore: 0, hpMult: 1, lane: 1, startAt: 6 }
    ]
  },
  {
    wave: 4,
    previewText: "\u96D9\u7DDA\u6DF7\u7DE8\uFF1A\u93E1\u76FE \xD74 \u2022 \u76FE\u885B \xD73 \u2022 \u9727\u7FBD \xD72 \u2022 \u7FA4\u87F2 \xD710",
    laneBadges: [
      { kind: "east", label: "\u6771\u968E\u91CD\u88DD" },
      { kind: "west", label: "\u897F\u5CFD\u7A81\u8972" }
    ],
    counterTower: "thunder",
    counterLabel: "\u843D\u96F7\u6E05\u7FA4\uFF0B\u65CB\u5203\u7834\u7532",
    clearBonus: 100,
    groups: [
      { role: "shield", count: 3, interval: 1.35, delayBefore: 0, hpMult: 1.15, lane: 0, startAt: 0 },
      { role: "scout", count: 6, interval: 0.72, delayBefore: 0, hpMult: 1.18, lane: 1, startAt: 1.4 },
      { role: "mirror_shield", count: 2, interval: 1.45, delayBefore: 0, hpMult: 1.12, lane: 0, startAt: 4.6 },
      { role: "mirror_shield", count: 2, interval: 1.45, delayBefore: 0, hpMult: 1.12, lane: 1, startAt: 5.5 },
      { role: "swarm", count: 10, interval: 0.34, delayBefore: 0, hpMult: 1.12, lane: 0, startAt: 7.6 },
      { role: "mist_beast", count: 2, interval: 1.35, delayBefore: 0, hpMult: 1.1, lane: 1, startAt: 8.8 }
    ]
  },
  {
    wave: 5,
    previewText: "\u91CD\u76FE\u7A81\u9032\uFF1A\u93E1\u76FE \xD75 \u2022 \u76FE\u885B \xD74 \u2022 \u9727\u7FBD \xD76",
    laneBadges: [{ kind: "dual", label: "\u6771\u968E\uFF0B\u897F\u5CFD\u5F37\u653B" }],
    counterTower: "frost",
    counterLabel: "\u971C\u71C8\u6291\u885D\uFF0B\u65CB\u5203\u7834\u7532\uFF0B\u9CF4\u9418\u63D0\u901F",
    clearBonus: 120,
    groups: [
      { role: "mirror_shield", count: 3, interval: 1.3, delayBefore: 0, hpMult: 1.24, lane: 0, startAt: 0 },
      { role: "mist_beast", count: 3, interval: 1.35, delayBefore: 0, hpMult: 1.18, lane: 1, startAt: 1 },
      { role: "shield", count: 4, interval: 1.2, delayBefore: 0, hpMult: 1.26, lane: 0, startAt: 4 },
      { role: "mirror_shield", count: 2, interval: 1.35, delayBefore: 0, hpMult: 1.24, lane: 1, startAt: 5.2 },
      { role: "mist_beast", count: 3, interval: 1.3, delayBefore: 0, hpMult: 1.22, lane: 0, startAt: 8.6 },
      { role: "swarm", count: 10, interval: 0.32, delayBefore: 0, hpMult: 1.22, lane: 1, startAt: 8.8 }
    ]
  },
  {
    wave: 6,
    previewText: "\u7D05\u7FBD\u93AE\u95DC\u8005\uFF08\u9996\u9818\uFF09\uFF0B \u897F\u5CFD\u9727\u7FBD\u7A81\u9032",
    laneBadges: [
      { kind: "east", label: "\u93AE\u95DC\u9996\u9818" },
      { kind: "west", label: "\u897F\u5CFD\u5305\u6284" }
    ],
    counterTower: "blade",
    counterLabel: "\u65CB\u5203\u7834\u7532\u30FB\u971C\u71C8\u7DE9\u901F\u30FB\u7834\u9632\u671F\u96C6\u706B",
    clearBonus: 0,
    groups: [
      { role: "shield", count: 2, interval: 1.2, delayBefore: 0, hpMult: 1.28, lane: 0, startAt: 0 },
      { role: "boss", count: 1, interval: 1, delayBefore: 0, hpMult: 0.9, lane: 0, startAt: 2.2 },
      { role: "mist_beast", count: 3, interval: 1.3, delayBefore: 0, hpMult: 1.22, lane: 1, startAt: 3.6 },
      { role: "mirror_shield", count: 2, interval: 1.3, delayBefore: 0, hpMult: 1.26, lane: 0, startAt: 5.8 },
      { role: "scout", count: 6, interval: 0.62, delayBefore: 0, hpMult: 1.32, lane: 1, startAt: 8.2 }
    ]
  }
];
var STAGE_ORDER = ["snow_bastion", "mirror_lake", "plum_pass", ...CAMPAIGN_STAGE_ORDER];
var STAGES = {
  ...CAMPAIGN_STAGES,
  snow_bastion: {
    id: "snow_bastion",
    title: "\u96EA\u5C71\u71C8\u57CE",
    subtitle: "LANTERN BASTION",
    summary: "\u7D93\u5178\u516B\u6CE2\u55AE\u8DEF\u5B88\u57CE\uFF0C\u4E5D\u5EA7\u96EA\u5DBA\u7BC9\u53F0\u7E31\u6DF1\u5354\u9632\uFF0C\u7D42\u5C40\u8FCE\u6230\u971C\u5CA9\u5DE8\u50CF\u9996\u9818\u3002",
    tag: "8 \u6CE2 \u2022 \u55AE\u8DEF \u2022 \u971C\u5CA9\u5DE8\u50CF",
    startingGold: STARTING_GOLD,
    maxCoreHp: MAX_CORE_HP,
    sockets: BUILD_SOCKETS,
    waves: WAVES,
    cameraTarget: { x: 0, y: 0.35, z: -0.7 },
    cameraOffset: { x: 2, y: 22, z: 24.4 },
    corePos: PATH_WAYPOINTS[PATH_WAYPOINTS.length - 1],
    bossName: "\u971C\u5CA9\u5DE8\u50CF",
    openingTip: "\u6230\u8853\u5EFA\u8B70\uFF1A\u9996\u6CE2\u65A5\u5019\u8ACB\u512A\u5148\u5EFA\u9020\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\uFF1B\u65CB\u5203\u6A5F\u95DC\u5C6C\u7834\u7532\u8F14\u52A9\u5854\uFF0C\u55AE\u9760\u9CF4\u9418\u81FA\uFF0B\u65CB\u5203\u6A5F\u95DC\u7121\u6CD5\u6514\u4E0B\u9577\u968A\u65A5\u5019\u3002",
    readyHint: "\u958B\u5C40\u5EFA\u8B70\u5148\u7BC9\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\u524B\u5236\u65A5\u5019\uFF08\u9CF4\u9418\uFF0B\u65CB\u5203\u96E3\u7368\u64CB\u9996\u6CE2\uFF09\uFF1B\u5012\u6578\u5F8C\u6575\u8ECD\u6703\u81EA\u52D5\u4F86\u8972",
    victoryTitle: "\u98A8\u96EA\u51F1\u65CB",
    victorySubtitle: "BASTION DEFENDED",
    victoryDesc: "\u516B\u6CE2\u5BD2\u6F6E\u8207\u971C\u5CA9\u5DE8\u50CF\u5DF2\u88AB\u5FB9\u5E95\u64CA\u9000\uFF0C\u71C8\u57CE\u6696\u706B\u9577\u660E\u4E0D\u6EC5\uFF01",
    defeatTitle: "\u71C8\u57CE\u5931\u5B88",
    defeatSubtitle: "GATE FALLEN",
    defeatDesc: "\u5BD2\u6F6E\u885D\u7834\u4E86\u71C8\u57CE\u4E3B\u9580\u3002\u8ABF\u6574\u7BAD\u6A13\u3001\u971C\u71C8\u3001\u843D\u96F7\u3001\u65CB\u5203\u8207\u9CF4\u9418\u9663\u578B\u518D\u6230\u4E00\u6B21\uFF01"
  },
  mirror_lake: {
    id: "mirror_lake",
    title: "\u93E1\u6E56\u68E7\u6A4B",
    subtitle: "MIRROR LAKE TRESTLE",
    summary: "\u96D9\u6E21\u53E3\u6728\u68E7\u6A4B\u5206\u8DEF\u9032\u903C\uFF0C\u65BC\u532F\u5FC3\u6C34\u69AD\u5408\u6D41\uFF01\u5584\u7528\u516D\u5EA7\u5206\u8DEF\u58A9\u53F0\u8207\u5169\u5EA7\u532F\u6D41\u6A1E\u7D10\uFF0C\u7834\u89E3\u4E94\u6CE2\u63DB\u8DEF\u593E\u64CA\u3002",
    tag: "5 \u6CE2 \u2022 \u96D9\u8DEF\u532F\u6D41 \u2022 \u6230\u8853\u8B0E\u984C",
    startingGold: 200,
    maxCoreHp: MAX_CORE_HP,
    sockets: LAKE_SOCKETS,
    waves: LAKE_WAVES,
    cameraTarget: { x: -0.4, y: 0.35, z: -0.3 },
    cameraOffset: { x: 1.8, y: 22.8, z: 24.6 },
    corePos: LAKE_POST_WAYPOINTS[LAKE_POST_WAYPOINTS.length - 1],
    openingTip: "\u6230\u8853\u5EFA\u8B70\uFF1A\u9996\u6CE2\u5317\u8DEF\u65A5\u5019\u8ACB\u5148\u914D\u7F6E\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\uFF1B\u65CB\u5203\u6A5F\u95DC\u70BA\u7834\u7532\u8F14\u52A9\u5854\uFF0C\u7559\u5F85\u91CD\u7532\u6216\u532F\u6D41\u53E3\u642D\u914D\u8F38\u51FA\u5854\u4F7F\u7528\u3002",
    readyHint: "\u7559\u610F\u4E0A\u65B9\u4F86\u8972\u8DEF\u7DDA\u5716\u793A\uFF01\u958B\u5C40\u5148\u65BC\u5317\u8DEF\u7BC9\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\u524B\u65A5\u5019\uFF0C\u52FF\u55AE\u9760\u9CF4\u9418\uFF0B\u65CB\u5203",
    victoryTitle: "\u93E1\u6E56\u5B89\u703E",
    victorySubtitle: "TRESTLE SECURED",
    victoryDesc: "\u4E94\u6CE2\u96D9\u8DEF\u5947\u8972\u5DF2\u65BC\u6C34\u69AD\u524D\u5168\u6578\u74E6\u89E3\uFF0C\u93E1\u6E56\u9577\u6A4B\u71C8\u706B\u4F9D\u820A\u6EAB\u67D4\u9577\u660E\uFF01",
    defeatTitle: "\u68E7\u6A4B\u5931\u5B88",
    defeatSubtitle: "HARBOR FALLEN",
    defeatDesc: "\u6575\u8ECD\u7A81\u7834\u4E86\u6C34\u69AD\u8207\u68E7\u6A4B\u9632\u7DDA\u3002\u8A66\u8457\u642D\u914D\u65CB\u5203\u7834\u7532\u3001\u9CF4\u9418\u63D0\u901F\u8207\u532F\u6D41\u9632\u7DDA\u518D\u6230\uFF01"
  },
  plum_pass: {
    id: "plum_pass",
    title: "\u7D05\u6885\u53E4\u95DC",
    subtitle: "RED PLUM ANCIENT PASS",
    summary: "\u5317\u5EAD\u9577\u968E\u6B63\u9053\u8CAB\u7A7F\u5169\u5EA7\u4E7E\u77F3\u7515\u57CE\u76F4\u901A\u6731\u6F06\u95DC\u9580\uFF1B\u897F\u5074\u6DF1\u5CFD\u6377\u5F91\u65BC\u7B2C 3 \u6CE2\u958B\u555F\u4E26\u65BC\u9580\u524D\u5408\u6D41\uFF01\u4E5D\u5EA7\u7BC9\u53F0\u517C\u9867\u9060\u5C04\u3001\u5074\u7FFC\u4F0F\u64CA\u8207\u7D42\u672B\u5171\u9632\u3002",
    tag: "6 \u6CE2 \u2022 \u6771\u968E\u897F\u5CFD \u2022 \u7D05\u7FBD\u93AE\u95DC\u8005",
    startingGold: 210,
    maxCoreHp: MAX_CORE_HP,
    sockets: PASS_SOCKETS,
    waves: PASS_WAVES,
    cameraTarget: { x: 0.2, y: 0.55, z: -0.9 },
    cameraOffset: { x: 2.1, y: 23.6, z: 25.6 },
    corePos: PASS_POST_WAYPOINTS[PASS_POST_WAYPOINTS.length - 1],
    bossName: "\u7D05\u7FBD\u93AE\u95DC\u8005",
    openingTip: "\u6230\u8853\u5EFA\u8B70\uFF1A\u958B\u5C40\u5148\u65BC\u6771\u968E\u300C\u6771\u95DC\u521D\u671B\u53F0\u300D\u7BC9\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\u6514\u622A\u65A5\u5019\uFF08\u52FF\u55AE\u9760\u9CF4\u9418\uFF0B\u65CB\u5203\uFF09\uFF0C\u4E26\u9810\u7559\u897F\u5CFD\u4F0F\u5175\u53F0\u9632\u5099\u7B2C 3 \u6CE2\u5947\u8972\u3002",
    readyHint: "\u958B\u5C40\u5148\u65BC\u6771\u968E\u7BC9\u300C\u7A7F\u96F2\u7BAD\u6A13\u300D\u524B\u65A5\u5019\uFF1B\u897F\u5CFD\u4F0F\u9053\uFF08\u5DE6\u4E0B\u7425\u73C0\u6A19\u8A18\uFF09\u5C07\u65BC\u7B2C 3 \u6CE2\u958B\u555F\uFF01",
    victoryTitle: "\u53E4\u95DC\u91CD\u660E",
    victorySubtitle: "ANCIENT PASS SECURED",
    victoryDesc: "\u7D05\u7FBD\u93AE\u95DC\u8005\u8207\u96D9\u7DDA\u5BD2\u8ECD\u7686\u5DF2\u6557\u9000\uFF0C\u7D05\u6885\u53E4\u95DC\u6731\u9580\u6696\u71C8\u6620\u7167\u9577\u968E\u5B89\u7136\u7121\u6059\uFF01",
    defeatTitle: "\u53E4\u95DC\u5931\u5B88",
    defeatSubtitle: "CRIMSON GATE FALLEN",
    defeatDesc: "\u6575\u8ECD\u653B\u7834\u4E86\u7D05\u6885\u53E4\u95DC\u6731\u6F06\u5927\u9580\u3002\u8A66\u8457\u65BC\u6771\u968E\u65E9\u6BB5\u8A2D\u7BAD\u6A13\u3001\u897F\u5CFD\u88DC\u971C\u71C8\u8207\u7BAD\u6A13\u3001\u9580\u524D\u914D\u65CB\u5203\u7834\u7532\u518D\u6230\uFF01"
  }
};

// src/world.ts
import * as THREE3 from "three";
function createSoftSnowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.45, "rgba(220, 240, 255, 0.75)");
  grad.addColorStop(1, "rgba(200, 230, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE3.CanvasTexture(canvas);
  tex.colorSpace = THREE3.SRGBColorSpace;
  return tex;
}
function createSkyDome() {
  const geo = new THREE3.SphereGeometry(95, 32, 20);
  const mat = new THREE3.ShaderMaterial({
    side: THREE3.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE3.Color(792364) },
      uMid: { value: new THREE3.Color(1781842) },
      uHorizon: { value: new THREE3.Color(3559288) },
      uWarmGlow: { value: new THREE3.Color(7031644) }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uWarmGlow;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.45, 0.68, h));
        col = mix(col, uZenith, smoothstep(0.68, 0.98, h));
        float eastWarm = smoothstep(-0.2, 0.9, vDir.x) * smoothstep(0.7, 0.42, h);
        col = mix(col, uWarmGlow, eastWarm * 0.32);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE3.Mesh(geo, mat);
}
function sampleTerrainHeight(x, z) {
  const anchors = [
    ...PATH_WAYPOINTS.map((p) => ({ x: p.x, y: p.y, z: p.z, w: 1.4 })),
    ...BUILD_SOCKETS.map((s) => ({ x: s.x, y: s.y, z: s.z, w: 1.8 })),
    { x: -13, y: 1.8, z: -10, w: 1 },
    { x: 11, y: 0, z: 7, w: 1.2 }
  ];
  let sumW = 0;
  let sumY = 0;
  for (const a of anchors) {
    const dx = x - a.x;
    const dz = z - a.z;
    const d2 = dx * dx + dz * dz + 0.35;
    const weight = a.w / (d2 * d2);
    sumW += weight;
    sumY += weight * a.y;
  }
  return sumW > 0 ? sumY / sumW : 0;
}
function buildTerrainAndCliffs(assets, curve) {
  const g = new THREE3.Group();
  const width = 30;
  const depth = 23;
  const segX = 56;
  const segZ = 44;
  const pathSamples = [];
  for (let i = 0; i <= 140; i++) {
    pathSamples.push(curve.getPointAt(i / 140));
  }
  const geo = new THREE3.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos2 = geo.attributes.position;
  for (let i = 0; i < pos2.count; i++) {
    const x = pos2.getX(i);
    const z = pos2.getZ(i);
    let y = sampleTerrainHeight(x, z);
    let minD2 = 999;
    for (const p of pathSamples) {
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) minD2 = d2;
    }
    const dist = Math.sqrt(minD2);
    if (dist < 1.55) {
      const factor = Math.max(0, 1 - dist / 1.55);
      y -= factor * 0.28;
    }
    const edgeDist = Math.max(Math.abs(x) / 15, Math.abs(z) / 11.5);
    if (edgeDist > 0.88) {
      y -= (edgeDist - 0.88) * 1.4;
    }
    pos2.setY(i, y);
  }
  geo.computeVertexNormals();
  const snowMat = new THREE3.MeshStandardMaterial({
    map: assets.snowTex.map,
    normalMap: assets.snowTex.normalMap,
    normalScale: new THREE3.Vector2(0.5, 0.5),
    roughnessMap: assets.snowTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.03,
    color: 13952244
  });
  const terrainMesh = new THREE3.Mesh(geo, snowMat);
  terrainMesh.receiveShadow = true;
  g.add(terrainMesh);
  const cliffGeo = new THREE3.BoxGeometry(width + 0.4, 5.2, depth + 0.4, 16, 2, 12);
  const cPos = cliffGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    if (y > 0) {
      cPos.setY(i, sampleTerrainHeight(x, z) - 0.52);
    } else {
      cPos.setY(i, -4.6);
      cPos.setX(i, x * 0.92);
      cPos.setZ(i, z * 0.92);
    }
  }
  cliffGeo.computeVertexNormals();
  const cliffMat = new THREE3.MeshStandardMaterial({
    map: assets.cliffTex.map,
    normalMap: assets.cliffTex.normalMap,
    normalScale: new THREE3.Vector2(0.85, 0.85),
    roughnessMap: assets.cliffTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.08,
    color: 9156314
  });
  const cliffMesh = new THREE3.Mesh(cliffGeo, cliffMat);
  cliffMesh.receiveShadow = true;
  cliffMesh.castShadow = true;
  g.add(cliffMesh);
  const baseSlab = new THREE3.Mesh(
    new THREE3.BoxGeometry(width * 0.94, 0.65, depth * 0.94),
    new THREE3.MeshStandardMaterial({ color: 1450035, roughness: 0.6, metalness: 0.2 })
  );
  baseSlab.position.y = -4.85;
  baseSlab.receiveShadow = true;
  g.add(baseSlab);
  return g;
}
function buildWindingStoneRoad(assets, curve) {
  const g = new THREE3.Group();
  const samples = 150;
  const halfW = 1.14;
  const positions = [];
  const uvs = [];
  const indices = [];
  const curbPos = [];
  const curbIdx = [];
  const totalLen = curve.getLength();
  const up = new THREE3.Vector3(0, 1, 0);
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE3.Vector3().crossVectors(tan, up).normalize();
    const lx = pt.x - right.x * halfW;
    const lz = pt.z - right.z * halfW;
    const rx = pt.x + right.x * halfW;
    const rz = pt.z + right.z * halfW;
    const baseY = Math.max(
      sampleTerrainHeight(pt.x, pt.z),
      sampleTerrainHeight(lx, lz),
      sampleTerrainHeight(rx, rz)
    );
    const roadY = baseY + 0.14;
    positions.push(lx, roadY, lz, rx, roadY, rz);
    const vCoord = t * totalLen / 2.2;
    uvs.push(0, vCoord, 1, vCoord);
    if (i < samples) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
    for (const side of [-1, 1]) {
      const cIn = halfW * side;
      const cOut = (halfW + 0.2) * side;
      const p1x = pt.x + right.x * cIn;
      const p1z = pt.z + right.z * cIn;
      const p2x = pt.x + right.x * cOut;
      const p2z = pt.z + right.z * cOut;
      curbPos.push(p1x, roadY + 0.08, p1z, p2x, roadY - 0.3, p2z);
    }
    if (i < samples) {
      const lBase = i * 4;
      curbIdx.push(lBase, lBase + 4, lBase + 1, lBase + 1, lBase + 4, lBase + 5);
      const rBase = i * 4 + 2;
      curbIdx.push(rBase + 1, rBase + 5, rBase, rBase, rBase + 5, rBase + 4);
    }
  }
  const roadGeo = new THREE3.BufferGeometry();
  roadGeo.setAttribute("position", new THREE3.Float32BufferAttribute(positions, 3));
  roadGeo.setAttribute("uv", new THREE3.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();
  const roadMat = new THREE3.MeshStandardMaterial({
    map: assets.roadTex.map,
    normalMap: assets.roadTex.normalMap,
    normalScale: new THREE3.Vector2(1, 1),
    roughnessMap: assets.roadTex.roughnessMap,
    roughness: 0.65,
    metalness: 0.08,
    color: 10137284
  });
  const roadMesh = new THREE3.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  g.add(roadMesh);
  const curbGeo = new THREE3.BufferGeometry();
  curbGeo.setAttribute("position", new THREE3.Float32BufferAttribute(curbPos, 3));
  curbGeo.setIndex(curbIdx);
  curbGeo.computeVertexNormals();
  const curbMesh = new THREE3.Mesh(
    curbGeo,
    new THREE3.MeshStandardMaterial({ color: 2897995, roughness: 0.8, side: THREE3.DoubleSide })
  );
  curbMesh.receiveShadow = true;
  curbMesh.castShadow = true;
  g.add(curbMesh);
  return g;
}
function buildBastionWalls(parent) {
  const wallMat = new THREE3.MeshStandardMaterial({ color: 2831944, roughness: 0.8 });
  const roofCapMat = new THREE3.MeshStandardMaterial({ color: 1976635, roughness: 0.6 });
  const placements = [
    [10.2, 0, 1.2, 3.4],
    [10.2, 0, 7.6, 3.4]
  ];
  for (const [x, y, z, len] of placements) {
    const wall = new THREE3.Mesh(new THREE3.BoxGeometry(0.65, 1.25, len), wallMat);
    wall.position.set(x, y + 0.62, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    parent.add(wall);
    const cap = new THREE3.Mesh(new THREE3.BoxGeometry(0.82, 0.14, len + 0.12), roofCapMat);
    cap.position.set(x, y + 1.3, z);
    cap.receiveShadow = true;
    parent.add(cap);
  }
}
function createDioramaWorld(scene, assets) {
  const group = new THREE3.Group();
  scene.add(group);
  scene.fog = new THREE3.FogExp2(1582912, 0.012);
  group.add(createSkyDome());
  const hemi = new THREE3.HemisphereLight(10735349, 2702166, 1.45);
  group.add(hemi);
  const sun = new THREE3.DirectionalLight(14478335, 2.35);
  sun.position.set(-15, 25, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 62;
  sun.shadow.camera.left = -17;
  sun.shadow.camera.right = 17;
  sun.shadow.camera.top = 15;
  sun.shadow.camera.bottom = -15;
  sun.shadow.bias = -6e-4;
  sun.target.position.set(0, 0, -1);
  group.add(sun);
  group.add(sun.target);
  const rim = new THREE3.DirectionalLight(6809849, 0.85);
  rim.position.set(16, 11, -18);
  group.add(rim);
  const curvePts = PATH_WAYPOINTS.map((p) => new THREE3.Vector3(p.x, p.y, p.z));
  const pathCurve = new THREE3.CatmullRomCurve3(curvePts, false, "centripetal", 0.35);
  const pathLength = pathCurve.getLength();
  group.add(buildTerrainAndCliffs(assets, pathCurve));
  group.add(buildWindingStoneRoad(assets, pathCurve));
  buildBastionWalls(group);
  const haloTex = createSoftSnowTexture();
  const spawnGate = instantiateModel(assets, "spawn_gate", 1.12);
  const p0 = PATH_WAYPOINTS[0];
  spawnGate.position.set(p0.x - 0.35, sampleTerrainHeight(p0.x - 0.35, p0.z), p0.z);
  spawnGate.rotation.y = Math.PI * 0.5;
  group.add(spawnGate);
  const spawnPointLight = new THREE3.PointLight(3718648, 14, 11, 1.5);
  spawnPointLight.position.set(p0.x + 0.5, p0.y + 1.8, p0.z);
  group.add(spawnPointLight);
  const spawnHalo = new THREE3.Sprite(
    new THREE3.SpriteMaterial({
      map: haloTex,
      color: 3718648,
      transparent: true,
      opacity: 0.42,
      blending: THREE3.AdditiveBlending,
      depthWrite: false
    })
  );
  spawnHalo.scale.set(3.2, 3.2, 1);
  spawnHalo.position.set(p0.x - 0.2, p0.y + 1.4, p0.z);
  group.add(spawnHalo);
  const coreGate = instantiateModel(assets, "lantern_gate", 1.15);
  const pEnd = PATH_WAYPOINTS[PATH_WAYPOINTS.length - 1];
  coreGate.position.set(pEnd.x + 0.4, sampleTerrainHeight(pEnd.x + 0.4, pEnd.z), pEnd.z);
  coreGate.rotation.y = -Math.PI * 0.5;
  group.add(coreGate);
  const corePointLight = new THREE3.PointLight(16756034, 28, 16, 1.45);
  corePointLight.position.set(pEnd.x - 0.7, pEnd.y + 2.2, pEnd.z);
  group.add(corePointLight);
  const coreHalo = new THREE3.Sprite(
    new THREE3.SpriteMaterial({
      map: haloTex,
      color: 16757575,
      transparent: true,
      opacity: 0.55,
      blending: THREE3.AdditiveBlending,
      depthWrite: false
    })
  );
  coreHalo.scale.set(4.5, 4.5, 1);
  coreHalo.position.set(pEnd.x + 0.1, pEnd.y + 2.1, pEnd.z);
  group.add(coreHalo);
  const plumSpots = [
    [-12.6, -9.2, 1.05, 0.3],
    [-12.2, -3.5, 0.95, 1.4],
    [-11.8, 4.8, 1.1, 2.2],
    [6.2, -8.5, 1.15, 0.8],
    [10.8, -6.4, 0.95, 2.5],
    [11.4, -1.6, 1.05, 1.1],
    [7.4, 7.6, 1.12, 0.5],
    [-6.6, 7.9, 1, 1.9],
    [-10.4, 8.2, 0.9, 2.8]
  ];
  for (const [x, z, s, rotY] of plumSpots) {
    const tree = instantiateModel(assets, "plum_tree", s);
    tree.position.set(x, sampleTerrainHeight(x, z) - 0.05, z);
    tree.rotation.y = rotY;
    group.add(tree);
  }
  const crystalSpots = [
    [-13.1, -6.5, 1.1, 0.4],
    [-9.2, -9.6, 0.95, 1.2],
    [1.8, -9.4, 1.05, 2.1],
    [11.8, -8.8, 1.15, 0.7],
    [12.4, 1.5, 0.9, 1.6],
    [-11.8, 1.2, 1, 2.4],
    [-4.5, 9.4, 0.85, 0.9]
  ];
  for (const [x, z, s, rotY] of crystalSpots) {
    const crystal = instantiateModel(assets, "ice_crystal", s);
    crystal.position.set(x, sampleTerrainHeight(x, z) - 0.04, z);
    crystal.rotation.y = rotY;
    crystal.traverse((o) => {
      if (o instanceof THREE3.Mesh) o.castShadow = false;
    });
    group.add(crystal);
  }
  const lanternSpots = [
    [-5.4, -9.3],
    [1.2, -8.2],
    [5.8, -1.2],
    [-2.5, -0.3],
    [-4.8, 5.2],
    [4.9, 5.9]
  ];
  for (let i = 0; i < lanternSpots.length; i++) {
    const [x, z] = lanternSpots[i];
    const y = sampleTerrainHeight(x, z);
    const lantern = instantiateModel(assets, "stone_lantern", 0.92);
    lantern.position.set(x, y, z);
    lantern.traverse((o) => {
      if (o instanceof THREE3.Mesh) o.castShadow = false;
    });
    group.add(lantern);
    const glow = new THREE3.Sprite(
      new THREE3.SpriteMaterial({
        map: haloTex,
        color: 16757575,
        transparent: true,
        opacity: 0.42,
        blending: THREE3.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.scale.set(1.6, 1.6, 1);
    glow.position.set(x, y + 0.96, z);
    group.add(glow);
  }
  const sockets = [];
  const socketHitMeshes = [];
  const plinthMat = new THREE3.MeshStandardMaterial({
    color: 3359061,
    roughness: 0.7,
    metalness: 0.15
  });
  const rimStoneMat = new THREE3.MeshStandardMaterial({
    color: 6583435,
    roughness: 0.6,
    metalness: 0.2
  });
  for (const s of BUILD_SOCKETS) {
    const root = new THREE3.Group();
    const groundY = sampleTerrainHeight(s.x, s.z);
    root.position.set(s.x, groundY, s.z);
    group.add(root);
    const base = new THREE3.Mesh(new THREE3.CylinderGeometry(0.82, 0.92, 0.22, 8), plinthMat);
    base.position.y = 0.11;
    base.castShadow = true;
    base.receiveShadow = true;
    root.add(base);
    const trim = new THREE3.Mesh(new THREE3.CylinderGeometry(0.76, 0.78, 0.06, 8), rimStoneMat);
    trim.position.y = 0.24;
    trim.receiveShadow = true;
    root.add(trim);
    const runeMat = new THREE3.MeshBasicMaterial({
      color: 6809849,
      transparent: true,
      opacity: 0.78,
      side: THREE3.DoubleSide
    });
    const runeRing = new THREE3.Mesh(new THREE3.RingGeometry(0.46, 0.66, 8), runeMat);
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.28;
    root.add(runeRing);
    const hitMesh = new THREE3.Mesh(
      new THREE3.CylinderGeometry(1.18, 1.18, 1.35, 10),
      new THREE3.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.68;
    hitMesh.userData.socketId = s.id;
    root.add(hitMesh);
    sockets.push({
      id: s.id,
      root,
      hitMesh,
      runeRing,
      runeMat,
      towerGroup: null,
      deckY: groundY,
      towerMountY: 0.25,
      rangePreviewY: groundY + 0.31
    });
    socketHitMeshes.push(hitMesh);
  }
  const snowCount = 440;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 34;
    snowPositions[i * 3 + 1] = Math.random() * 16 + 0.5;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    snowSeeds[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE3.BufferGeometry();
  snowGeo.setAttribute("position", new THREE3.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE3.PointsMaterial({
    size: 0.34,
    map: createSoftSnowTexture(),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE3.AdditiveBlending,
    color: 15135743
  });
  const snowPoints = new THREE3.Points(snowGeo, snowMat);
  group.add(snowPoints);
  const mainLaneMat = new THREE3.MeshBasicMaterial({
    color: 6809849,
    transparent: true,
    opacity: 0.62,
    side: THREE3.DoubleSide,
    depthWrite: false
  });
  const mainChev = new THREE3.Shape();
  mainChev.moveTo(-0.34, -0.18);
  mainChev.lineTo(0, 0.22);
  mainChev.lineTo(0.34, -0.18);
  mainChev.lineTo(0.34, -0.02);
  mainChev.lineTo(0, 0.38);
  mainChev.lineTo(-0.34, -0.02);
  mainChev.closePath();
  const mainDia = new THREE3.Shape();
  mainDia.moveTo(0, -0.24);
  mainDia.lineTo(0.14, -0.1);
  mainDia.lineTo(0, 0.04);
  mainDia.lineTo(-0.14, -0.1);
  mainDia.closePath();
  const mainMarkerGeo = new THREE3.ShapeGeometry([mainChev, mainDia]);
  mainMarkerGeo.rotateX(-Math.PI / 2);
  const mainMarkers = [];
  for (const frac of [0.05, 0.13, 0.22]) {
    const pt = pathCurve.getPointAt(frac);
    const tan = pathCurve.getTangentAt(frac).normalize();
    const m = new THREE3.Mesh(mainMarkerGeo, mainLaneMat);
    const gy = sampleTerrainHeight(pt.x, pt.z) + 0.16;
    m.position.set(pt.x, gy, pt.z);
    m.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(m);
    mainMarkers.push(m);
  }
  let activeMain = true;
  let activeSnowCount = snowCount;
  function setLowFx(enabled) {
    activeSnowCount = enabled ? Math.floor(snowCount * 0.25) : snowCount;
    snowGeo.setDrawRange(0, activeSnowCount);
    sun.castShadow = !enabled;
  }
  function setActiveLanes(lanes2) {
    activeMain = lanes2.length === 0 || lanes2.includes(0);
  }
  function getPathLength(_lane) {
    return pathLength;
  }
  function samplePath(t, _lane, outPos, outTan) {
    const clamped = Math.max(0, Math.min(1, t));
    pathCurve.getPointAt(clamped, outPos);
    pathCurve.getTangentAt(clamped, outTan);
    outPos.y = sampleTerrainHeight(outPos.x, outPos.z) + 0.05;
  }
  function update(dt, elapsed) {
    const pos2 = snowGeo.attributes.position;
    for (let i = 0; i < activeSnowCount; i++) {
      let x = pos2.getX(i) + Math.sin(elapsed * 0.8 + snowSeeds[i]) * dt * 0.55 + dt * 0.25;
      let y = pos2.getY(i) - dt * (1.2 + snowSeeds[i] % 0.7);
      let z = pos2.getZ(i) + Math.cos(elapsed * 0.65 + snowSeeds[i]) * dt * 0.35;
      if (y < -0.5) {
        y = 16;
        x = (Math.random() - 0.5) * 34;
        z = (Math.random() - 0.5) * 28;
      }
      if (x > 17) x = -17;
      pos2.setXYZ(i, x, y, z);
    }
    pos2.needsUpdate = true;
    const mPulse = 0.5 + 0.5 * Math.sin(elapsed * 3.8);
    mainLaneMat.opacity = activeMain ? 0.36 + mPulse * 0.34 : 0.16;
    for (let i = 0; i < mainMarkers.length; i++) {
      mainMarkers[i].scale.setScalar(activeMain ? 1 + 0.07 * Math.sin(elapsed * 3.8 - i * 0.7) : 0.9);
    }
    corePointLight.intensity = 25 + Math.sin(elapsed * 4.2) * 2.2 + Math.sin(elapsed * 7.1) * 1.1;
    spawnPointLight.intensity = 11 + Math.sin(elapsed * 2.8) * 1.8;
    for (const s of sockets) {
      if (!s.towerGroup) {
        s.runeRing.rotation.z = elapsed * 0.55;
        s.runeMat.opacity = 0.52 + Math.sin(elapsed * 3 + s.id) * 0.24;
      }
    }
  }
  function dispose() {
    scene.remove(group);
    group.traverse((obj) => {
      if (obj instanceof THREE3.Mesh || obj instanceof THREE3.Points || obj instanceof THREE3.Sprite) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m?.dispose();
        }
      }
    });
  }
  return {
    group,
    sockets,
    socketHitMeshes,
    corePointLight,
    update,
    setLowFx,
    setActiveLanes,
    getPathLength,
    samplePath,
    getSocketBaseY: (socketId) => sockets[socketId]?.deckY ?? 0,
    dispose
  };
}

// src/lakeWorld.ts
import * as THREE4 from "three";
function createSoftSnowTexture2() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.45, "rgba(220, 242, 255, 0.72)");
  grad.addColorStop(1, "rgba(200, 232, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE4.CanvasTexture(canvas);
  tex.colorSpace = THREE4.SRGBColorSpace;
  return tex;
}
function createLakeSkyDome() {
  const geo = new THREE4.SphereGeometry(95, 32, 20);
  const mat = new THREE4.ShaderMaterial({
    side: THREE4.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE4.Color(463394) },
      uMid: { value: new THREE4.Color(1189956) },
      uHorizon: { value: new THREE4.Color(2639720) },
      uAmberGlow: { value: new THREE4.Color(8147784) }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uAmberGlow;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.46, 0.68, h));
        col = mix(col, uZenith, smoothstep(0.68, 0.98, h));
        float eastWarm = smoothstep(-0.1, 0.9, vDir.x) * smoothstep(0.68, 0.43, h);
        col = mix(col, uAmberGlow, eastWarm * 0.34);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE4.Mesh(geo, mat);
}
var SHORE_BLOBS = [
  // North-West Ferry Bank (North Spawn)
  { x: -12.6, z: -8, rx: 4.2, rz: 3.4, peakY: 1.05 },
  { x: -10.5, z: -7.2, rx: 2.8, rz: 2.2, peakY: 0.44 },
  // South-West Shoal Bank (South Spawn)
  { x: -12.5, z: 5.8, rx: 4.1, rz: 3.6, peakY: 1.02 },
  { x: -10.4, z: 4.8, rx: 2.7, rz: 2.2, peakY: 0.44 },
  // Central Jade-Ice Shoal Island (visually separates the two bridges)
  { x: -5.6, z: -1.3, rx: 2.8, rz: 2.1, peakY: 0.68 },
  // East Harbor Bastion Bank (Core Gate)
  { x: 11.4, z: 4.2, rx: 3.8, rz: 4.4, peakY: 0.92 },
  { x: 9.6, z: 3.6, rx: 2.4, rz: 2.4, peakY: 0.44 },
  // Outer Scenic Corners
  { x: 10.8, z: -7.4, rx: 3.4, rz: 2.8, peakY: 0.85 },
  { x: -13.6, z: -1.4, rx: 2.5, rz: 3.2, peakY: 0.72 }
];
function sampleShoreHeight(x, z) {
  let maxH = -1.25;
  const ridgeNoise = Math.sin(x * 0.95 + z * 0.65) * 0.11 + Math.cos(x * 1.85 - z * 1.55) * 0.06 + Math.sin(x * 3.1 + z * 2.7) * 0.025;
  for (const b of SHORE_BLOBS) {
    const dx = (x - b.x) / b.rx;
    const dz = (z - b.z) / b.rz;
    const r2 = dx * dx + dz * dz + ridgeNoise * 0.28;
    if (r2 < 1.35) {
      const falloff = Math.max(0, 1 - Math.max(0, r2) / 1.35);
      const stepped = Math.pow(falloff, 0.78) + Math.sin(falloff * Math.PI * 3) * 0.04;
      const h = -1.25 + (b.peakY + 1.25) * THREE4.MathUtils.clamp(stepped, 0, 1.05);
      if (h > maxH) maxH = h;
    }
  }
  return maxH;
}
function buildLakeBasinAndShores(assets) {
  const g = new THREE4.Group();
  const width = 31;
  const depth = 23.4;
  const geo = new THREE4.PlaneGeometry(width, depth, 72, 56);
  geo.rotateX(-Math.PI / 2);
  const pos2 = geo.attributes.position;
  for (let i = 0; i < pos2.count; i++) {
    const x = pos2.getX(i);
    const z = pos2.getZ(i);
    let y = sampleShoreHeight(x, z);
    const edge2 = Math.max(Math.abs(x) / (width * 0.5), Math.abs(z) / (depth * 0.5));
    if (edge2 > 0.94 && y < -0.15) {
      y = Math.max(y, -0.12 + (edge2 - 0.94) * 3.2);
    }
    pos2.setY(i, y);
  }
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos2.count * 3);
  const cBed = new THREE4.Color(726820);
  const cJade = new THREE4.Color(4622477);
  const cSnow = new THREE4.Color(14018036);
  const tmpCol = new THREE4.Color();
  for (let i = 0; i < pos2.count; i++) {
    const y = pos2.getY(i);
    const ny = norm.getY(i);
    if (y < -0.45) {
      tmpCol.copy(cBed);
    } else if (y < -0.05) {
      const t = (y + 0.45) / 0.4;
      tmpCol.copy(cBed).lerp(cJade, t);
    } else {
      const snowBlend = THREE4.MathUtils.smoothstep(ny, 0.72, 0.93) * THREE4.MathUtils.smoothstep(y, 0.04, 0.36);
      tmpCol.copy(cJade).lerp(cSnow, snowBlend);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  geo.setAttribute("color", new THREE4.BufferAttribute(colors, 3));
  const shoreMat = new THREE4.MeshStandardMaterial({
    map: assets.jadeIceTex.map,
    normalMap: assets.jadeIceTex.normalMap,
    normalScale: new THREE4.Vector2(0.95, 0.95),
    roughnessMap: assets.jadeIceTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.04,
    vertexColors: true
  });
  const basinMesh = new THREE4.Mesh(geo, shoreMat);
  basinMesh.receiveShadow = true;
  g.add(basinMesh);
  const skirtMat = new THREE4.MeshStandardMaterial({
    map: assets.cliffTex.map,
    normalMap: assets.cliffTex.normalMap,
    normalScale: new THREE4.Vector2(0.8, 0.8),
    color: 3886435,
    roughness: 0.82,
    metalness: 0.12
  });
  const skirtGeo = new THREE4.BoxGeometry(width + 0.35, 3.6, depth + 0.35, 16, 1, 12);
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    if (y > 0) {
      const edge2 = Math.max(Math.abs(x) / (width * 0.5), Math.abs(z) / (depth * 0.5));
      const rimH = edge2 > 0.95 ? -0.14 : -1.35;
      sPos.setY(i, Math.max(rimH, sampleShoreHeight(x, z) - 0.18));
    } else {
      sPos.setY(i, -3.55);
      sPos.setX(i, x * 0.94);
      sPos.setZ(i, z * 0.94);
    }
  }
  skirtGeo.computeVertexNormals();
  const skirtMesh = new THREE4.Mesh(skirtGeo, skirtMat);
  skirtMesh.receiveShadow = true;
  skirtMesh.castShadow = true;
  g.add(skirtMesh);
  const plinth = new THREE4.Mesh(
    new THREE4.BoxGeometry(width * 0.96, 0.55, depth * 0.96),
    new THREE4.MeshStandardMaterial({ color: 1120810, roughness: 0.55, metalness: 0.25 })
  );
  plinth.position.y = -3.75;
  plinth.receiveShadow = true;
  g.add(plinth);
  return g;
}
var MAX_SHADER_LANTERNS = 16;
function createMirrorLakeWater(assets, amberLanterns, jadeBeacons) {
  const w = 29.8;
  const d = 22.2;
  const geo = new THREE4.PlaneGeometry(w, d, 72, 56);
  geo.rotateX(-Math.PI / 2);
  const pos2 = geo.attributes.position;
  const depthAttr = new Float32Array(pos2.count);
  for (let i = 0; i < pos2.count; i++) {
    const x = pos2.getX(i);
    const z = pos2.getZ(i);
    const shoreY = sampleShoreHeight(x, z);
    depthAttr[i] = THREE4.MathUtils.clamp(-0.35 - shoreY, 0, 1.2);
  }
  geo.setAttribute("aDepth", new THREE4.BufferAttribute(depthAttr, 1));
  const paddedAmber = [];
  for (let i = 0; i < MAX_SHADER_LANTERNS; i++) {
    paddedAmber.push(amberLanterns[i] ?? new THREE4.Vector2(999, 999));
  }
  const paddedJade = [
    jadeBeacons[0] ?? new THREE4.Vector2(999, 999),
    jadeBeacons[1] ?? new THREE4.Vector2(999, 999)
  ];
  const uniforms = {
    uTime: { value: 0 },
    uNormalMap: { value: assets.waterNormalTex },
    uLanterns: { value: paddedAmber },
    uLanternCount: { value: Math.min(amberLanterns.length, MAX_SHADER_LANTERNS) },
    uJadeBeacons: { value: paddedJade },
    uCameraPos: { value: new THREE4.Vector3(2, 22, 24) }
  };
  const mat = new THREE4.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `
      attribute float aDepth;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vUv = uv;
        vDepth = aDepth;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uNormalMap;
      uniform vec2 uLanterns[${MAX_SHADER_LANTERNS}];
      uniform int uLanternCount;
      uniform vec2 uJadeBeacons[2];
      uniform vec3 uCameraPos;

      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vDepth;

      void main() {
        // Dual calm ripple normal sampling
        vec2 uv1 = vUv * vec2(5.5, 4.2) + vec2(uTime * 0.014, uTime * 0.009);
        vec2 uv2 = vUv * vec2(8.0, 6.2) - vec2(uTime * 0.011, uTime * 0.016);
        vec3 n1 = texture2D(uNormalMap, uv1).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, uv2).xyz * 2.0 - 1.0;
        vec3 nrm = normalize(vec3((n1.x + n2.x) * 0.32, 1.0, (n1.y + n2.y) * 0.32));

        vec3 viewDir = normalize(uCameraPos - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, nrm), 0.0), 3.0);

        // Deep still mirror lake indigo-jade base + moonlit sky reflection
        vec3 deepWater = vec3(0.032, 0.075, 0.135);
        vec3 shallowJade = vec3(0.085, 0.215, 0.270);
        vec3 skyReflect = vec3(0.16, 0.28, 0.44);

        float shallowMix = 1.0 - smoothstep(0.02, 0.55, vDepth);
        vec3 col = mix(deepWater, shallowJade, shallowMix * 0.65);
        col = mix(col, skyReflect, clamp(fresnel * 0.68 + 0.08, 0.0, 0.72));

        // Subtle shore ice rim frost along shallow edges
        float rim = (1.0 - smoothstep(0.0, 0.14, vDepth)) * 0.42;
        col += vec3(0.45, 0.75, 0.85) * rim;

        // Warm amber reflection lanes beneath every bridge, pavilion & core lantern
        vec3 amberGlow = vec3(0.0);
        for (int i = 0; i < ${MAX_SHADER_LANTERNS}; i++) {
          if (i >= uLanternCount) break;
          vec2 lp = uLanterns[i];
          vec2 d = vWorldPos.xz - lp;
          // Elongated reflection lane stretching forward toward camera (+Z) with gentle ripple shimmer
          float rippleX = nrm.x * (0.48 + max(d.y, 0.0) * 0.22);
          float dx = d.x + rippleX;
          float laneWidth = 0.26 + max(d.y, 0.0) * 0.06;
          float colCore = exp(-(dx * dx) / (laneWidth * laneWidth));
          // Stretch more forward (+Z) than backward (-Z)
          float dzScaled = d.y > 0.0 ? d.y / 3.4 : d.y / 1.05;
          float colLen = exp(-(dzScaled * dzScaled));
          float shimmer = 0.76 + 0.24 * sin(d.y * 5.2 - uTime * 2.4 + nrm.z * 7.0);
          float poolGlow = exp(-(dot(d, d)) / 1.35) * 0.45;
          amberGlow += vec3(1.0, 0.64, 0.22) * (colCore * colLen * shimmer * 0.92 + poolGlow);
        }

        // Cool jade-cyan spawn beacon reflection
        vec3 jadeGlow = vec3(0.0);
        for (int j = 0; j < 2; j++) {
          vec2 jp = uJadeBeacons[j];
          vec2 d = vWorldPos.xz - jp;
          float dx = d.x + nrm.x * 0.42;
          float colCore = exp(-(dx * dx) / 0.16);
          float dzScaled = d.y > 0.0 ? d.y / 2.8 : d.y / 1.0;
          float colLen = exp(-(dzScaled * dzScaled));
          jadeGlow += vec3(0.22, 0.82, 0.92) * (colCore * colLen * 0.62 + exp(-dot(d, d) / 1.4) * 0.35);
        }

        col += amberGlow + jadeGlow;
        gl_FragColor = vec4(col, 0.96);
      }
    `
  });
  const mesh = new THREE4.Mesh(geo, mat);
  mesh.position.y = -0.32;
  mesh.receiveShadow = false;
  return { mesh, uniforms };
}
function createBeveledPlankGeometry(width, height, depth) {
  const hw = depth * 0.5;
  const hh = height * 0.5;
  const bev = 0.025;
  const shape = new THREE4.Shape();
  shape.moveTo(-hw + bev, -hh);
  shape.lineTo(hw - bev, -hh);
  shape.lineTo(hw, -hh + bev);
  shape.lineTo(hw, hh - bev);
  shape.lineTo(hw - bev, hh);
  shape.lineTo(-hw + bev, hh);
  shape.lineTo(-hw, hh - bev);
  shape.lineTo(-hw, -hh + bev);
  shape.closePath();
  const geo = new THREE4.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 1
  });
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}
function buildTimberTrestleBridges(assets, curves) {
  const g = new THREE4.Group();
  const lanternCoords = [];
  const timberMat = new THREE4.MeshStandardMaterial({
    map: assets.darkTimberTex.map,
    normalMap: assets.darkTimberTex.normalMap,
    normalScale: new THREE4.Vector2(0.95, 0.95),
    roughnessMap: assets.darkTimberTex.roughnessMap,
    roughness: 0.8,
    metalness: 0.06,
    color: 12240596
  });
  const bronzeMat = new THREE4.MeshStandardMaterial({
    color: 10910790,
    roughness: 0.36,
    metalness: 0.76
  });
  const snowMat = new THREE4.MeshStandardMaterial({
    color: 14478327,
    roughness: 0.86,
    metalness: 0.02
  });
  const mergePt = new THREE4.Vector3(LAKE_MERGE_POINT.x, LAKE_MERGE_POINT.y, LAKE_MERGE_POINT.z);
  const up = new THREE4.Vector3(0, 1, 0);
  const plankTransforms = [];
  const postTransforms = [];
  const capTransforms = [];
  const snowCapTransforms = [];
  const pilingTransforms = [];
  const collarTransforms = [];
  const crossTieTransforms = [];
  const railTransforms = [];
  const dummy = new THREE4.Object3D();
  for (let cIdx = 0; cIdx < curves.length; cIdx++) {
    const curve = curves[cIdx];
    const len = curve.getLength();
    const plankStep = 0.41;
    const plankCount = Math.max(4, Math.floor(len / plankStep));
    for (let i = 0; i <= plankCount; i++) {
      const t = i / plankCount;
      const pt = curve.getPointAt(t);
      if (pt.distanceTo(mergePt) < 1.56) continue;
      const tan = curve.getTangentAt(t).normalize();
      const yaw = Math.atan2(tan.x, tan.z);
      const yJitter = (i % 3 - 1) * 8e-3;
      dummy.position.set(pt.x, pt.y - 0.06 + yJitter, pt.z);
      dummy.rotation.set(0, yaw + (i % 2 === 0 ? 1 : -1) * 0.012, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      plankTransforms.push(dummy.matrix.clone());
    }
    const bayStep = 2.05;
    const bayCount = Math.max(2, Math.round(len / bayStep));
    const prevLeft = new THREE4.Vector3();
    const prevRight = new THREE4.Vector3();
    let hasPrev = false;
    for (let i = 0; i <= bayCount; i++) {
      const t = i / bayCount;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const right = new THREE4.Vector3().crossVectors(tan, up).normalize();
      const yaw = Math.atan2(tan.x, tan.z);
      const nearMerge = pt.distanceTo(mergePt) < 2.15;
      const onDryShore = sampleShoreHeight(pt.x, pt.z) > 0.25;
      const leftPos = pt.clone().addScaledVector(right, -1.1);
      const rightPos = pt.clone().addScaledVector(right, 1.1);
      if (!nearMerge) {
        dummy.position.set(pt.x, pt.y - 0.16, pt.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        crossTieTransforms.push(dummy.matrix.clone());
        if (!onDryShore) {
          for (const sidePos of [leftPos, rightPos]) {
            dummy.position.set(sidePos.x, -0.45, sidePos.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            pilingTransforms.push(dummy.matrix.clone());
            dummy.position.set(sidePos.x, -0.22, sidePos.z);
            dummy.rotation.set(0, yaw, 0);
            dummy.updateMatrix();
            collarTransforms.push(dummy.matrix.clone());
          }
        }
        for (const sidePos of [leftPos, rightPos]) {
          dummy.position.set(sidePos.x, pt.y + 0.16, sidePos.z);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          postTransforms.push(dummy.matrix.clone());
          dummy.position.set(sidePos.x, pt.y + 0.41, sidePos.z);
          dummy.updateMatrix();
          capTransforms.push(dummy.matrix.clone());
          dummy.position.set(sidePos.x, pt.y + 0.445, sidePos.z);
          dummy.updateMatrix();
          snowCapTransforms.push(dummy.matrix.clone());
        }
        if (hasPrev) {
          for (const [a, b] of [
            [prevLeft, leftPos],
            [prevRight, rightPos]
          ]) {
            const segLen = a.distanceTo(b);
            if (segLen > 0.2 && segLen < 4.2) {
              const mid = new THREE4.Vector3().addVectors(a, b).multiplyScalar(0.5);
              const segDir = new THREE4.Vector3().subVectors(b, a);
              const segYaw = Math.atan2(segDir.x, segDir.z);
              dummy.position.set(mid.x, mid.y + 0.29, mid.z);
              dummy.rotation.set(0, segYaw, 0);
              dummy.scale.set(1, 1, segLen);
              dummy.updateMatrix();
              railTransforms.push(dummy.matrix.clone());
              dummy.position.set(mid.x, mid.y - 0.14, mid.z);
              dummy.scale.set(1.4, 1.8, segLen);
              dummy.updateMatrix();
              railTransforms.push(dummy.matrix.clone());
            }
          }
        }
      }
      prevLeft.copy(leftPos);
      prevRight.copy(rightPos);
      hasPrev = !nearMerge;
    }
    const lanternFractions = cIdx < 2 ? [0.3, 0.66] : [0.58];
    for (const frac of lanternFractions) {
      const pt = curve.getPointAt(frac);
      const tan = curve.getTangentAt(frac).normalize();
      const right = new THREE4.Vector3().crossVectors(tan, up).normalize();
      const sideSign = cIdx === 0 ? -1 : 1;
      const lp = pt.clone().addScaledVector(right, sideSign * 1.18);
      const post = instantiateModel(assets, "lake_lantern_post", 0.96);
      post.position.set(lp.x, pt.y - 0.05, lp.z);
      post.rotation.y = Math.atan2(-right.x * sideSign, -right.z * sideSign);
      post.traverse((o) => {
        if (o instanceof THREE4.Mesh) o.castShadow = false;
      });
      g.add(post);
      lanternCoords.push(new THREE4.Vector2(lp.x, lp.z));
    }
  }
  const addInstanced = (geo, mat, matrices, cast = true) => {
    if (matrices.length === 0) return;
    const im = new THREE4.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) {
      im.setMatrixAt(i, matrices[i]);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = cast;
    im.receiveShadow = true;
    g.add(im);
  };
  addInstanced(createBeveledPlankGeometry(2.14, 0.11, 0.34), timberMat, plankTransforms, true);
  addInstanced(new THREE4.BoxGeometry(2.58, 0.15, 0.16), timberMat, crossTieTransforms, true);
  addInstanced(new THREE4.CylinderGeometry(0.1, 0.12, 1.85, 8), timberMat, pilingTransforms, true);
  addInstanced(new THREE4.CylinderGeometry(0.135, 0.135, 0.1, 8), bronzeMat, collarTransforms, false);
  addInstanced(new THREE4.BoxGeometry(0.13, 0.44, 0.13), timberMat, postTransforms, true);
  addInstanced(new THREE4.BoxGeometry(0.16, 0.06, 0.16), bronzeMat, capTransforms, false);
  addInstanced(new THREE4.BoxGeometry(0.13, 0.035, 0.13), snowMat, snowCapTransforms, false);
  addInstanced(new THREE4.BoxGeometry(0.075, 0.065, 1), timberMat, railTransforms, true);
  return { group: g, lanternCoords };
}
function createMirrorLakeWorld(scene, assets) {
  const group = new THREE4.Group();
  scene.add(group);
  scene.fog = new THREE4.FogExp2(1122872, 0.011);
  group.add(createLakeSkyDome());
  const hemi = new THREE4.HemisphereLight(10341106, 1912648, 1.48);
  group.add(hemi);
  const sun = new THREE4.DirectionalLight(14215935, 2.3);
  sun.position.set(-15, 25, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 62;
  sun.shadow.camera.left = -17;
  sun.shadow.camera.right = 17;
  sun.shadow.camera.top = 15;
  sun.shadow.camera.bottom = -15;
  sun.shadow.bias = -6e-4;
  sun.target.position.set(0, 0, 0);
  group.add(sun);
  group.add(sun.target);
  const rim = new THREE4.DirectionalLight(6220500, 0.78);
  rim.position.set(16, 11, -18);
  group.add(rim);
  const northPreCurve = new THREE4.CatmullRomCurve3(
    LAKE_NORTH_PRE_WAYPOINTS.map((p) => new THREE4.Vector3(p.x, p.y, p.z)),
    false,
    "centripetal",
    0.35
  );
  const southPreCurve = new THREE4.CatmullRomCurve3(
    LAKE_SOUTH_PRE_WAYPOINTS.map((p) => new THREE4.Vector3(p.x, p.y, p.z)),
    false,
    "centripetal",
    0.35
  );
  const postCurve = new THREE4.CatmullRomCurve3(
    LAKE_POST_WAYPOINTS.map((p) => new THREE4.Vector3(p.x, p.y, p.z)),
    false,
    "centripetal",
    0.35
  );
  const northPreLen = northPreCurve.getLength();
  const southPreLen = southPreCurve.getLength();
  const postLen = postCurve.getLength();
  const laneLengths = [northPreLen + postLen, southPreLen + postLen];
  group.add(buildLakeBasinAndShores(assets));
  const { group: bridgeGroup, lanternCoords } = buildTimberTrestleBridges(assets, [
    northPreCurve,
    southPreCurve,
    postCurve
  ]);
  group.add(bridgeGroup);
  const haloTex = createSoftSnowTexture2();
  for (const lc of lanternCoords) {
    const glow = new THREE4.Sprite(
      new THREE4.SpriteMaterial({
        map: haloTex,
        color: 16757575,
        transparent: true,
        opacity: 0.44,
        blending: THREE4.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.scale.set(1.85, 1.85, 1);
    glow.position.set(lc.x, 1.55, lc.y);
    group.add(glow);
  }
  const spawnPositions = [
    [LAKE_NORTH_PRE_WAYPOINTS[0].x - 0.35, LAKE_NORTH_PRE_WAYPOINTS[0].y, LAKE_NORTH_PRE_WAYPOINTS[0].z],
    [LAKE_SOUTH_PRE_WAYPOINTS[0].x - 0.35, LAKE_SOUTH_PRE_WAYPOINTS[0].y, LAKE_SOUTH_PRE_WAYPOINTS[0].z]
  ];
  const spawnLights = [];
  const jadeBeacons = [];
  for (const [sx, sy, sz] of spawnPositions) {
    const sg = instantiateModel(assets, "lake_spawn_gate", 1.05);
    sg.position.set(sx, sy - 0.05, sz);
    sg.rotation.y = Math.PI * 0.5;
    group.add(sg);
    const spl = new THREE4.PointLight(3718648, 12, 10, 1.5);
    spl.position.set(sx + 0.5, sy + 1.65, sz);
    group.add(spl);
    spawnLights.push(spl);
    const halo = new THREE4.Sprite(
      new THREE4.SpriteMaterial({
        map: haloTex,
        color: 3718648,
        transparent: true,
        opacity: 0.4,
        blending: THREE4.AdditiveBlending,
        depthWrite: false
      })
    );
    halo.scale.set(2.9, 2.9, 1);
    halo.position.set(sx + 0.2, sy + 1.4, sz);
    group.add(halo);
    jadeBeacons.push(new THREE4.Vector2(sx + 0.6, sz));
  }
  const pavilion = instantiateModel(assets, "lake_pavilion", 1.06);
  pavilion.position.set(LAKE_MERGE_POINT.x, LAKE_MERGE_POINT.y, LAKE_MERGE_POINT.z);
  pavilion.rotation.y = Math.atan2(
    LAKE_POST_WAYPOINTS[1].x - LAKE_MERGE_POINT.x,
    LAKE_POST_WAYPOINTS[1].z - LAKE_MERGE_POINT.z
  );
  group.add(pavilion);
  const pavilionLight = new THREE4.PointLight(16758861, 18, 13, 1.4);
  pavilionLight.position.set(LAKE_MERGE_POINT.x, LAKE_MERGE_POINT.y + 2.1, LAKE_MERGE_POINT.z);
  group.add(pavilionLight);
  lanternCoords.push(
    new THREE4.Vector2(LAKE_MERGE_POINT.x - 1.2, LAKE_MERGE_POINT.z - 1),
    new THREE4.Vector2(LAKE_MERGE_POINT.x + 1.2, LAKE_MERGE_POINT.z + 1),
    new THREE4.Vector2(LAKE_MERGE_POINT.x - 1, LAKE_MERGE_POINT.z + 1.2)
  );
  const pEnd = LAKE_POST_WAYPOINTS[LAKE_POST_WAYPOINTS.length - 1];
  const coreGate = instantiateModel(assets, "lake_core_gate", 1.12);
  coreGate.position.set(pEnd.x + 0.45, pEnd.y - 0.05, pEnd.z);
  coreGate.rotation.y = -Math.PI * 0.42;
  group.add(coreGate);
  const corePointLight = new THREE4.PointLight(16756034, 14, 15, 1.45);
  corePointLight.position.set(pEnd.x - 1.15, pEnd.y + 2.35, pEnd.z);
  group.add(corePointLight);
  const coreHalo = new THREE4.Sprite(
    new THREE4.SpriteMaterial({
      map: haloTex,
      color: 16757575,
      transparent: true,
      opacity: 0.56,
      blending: THREE4.AdditiveBlending,
      depthWrite: false
    })
  );
  coreHalo.scale.set(4.3, 4.3, 1);
  coreHalo.position.set(pEnd.x + 0.1, pEnd.y + 2, pEnd.z);
  group.add(coreHalo);
  lanternCoords.push(
    new THREE4.Vector2(pEnd.x - 0.2, pEnd.z - 0.9),
    new THREE4.Vector2(pEnd.x - 0.2, pEnd.z + 0.9)
  );
  const { mesh: waterMesh, uniforms: waterUniforms } = createMirrorLakeWater(
    assets,
    lanternCoords,
    jadeBeacons
  );
  group.add(waterMesh);
  const iceShelfSpots = [
    [-6.2, -1.6, 1.08, 0.3],
    [-4.8, -0.8, 0.92, 2.4],
    [-11.8, -4.6, 1.02, 1.1],
    [-12.1, 2.8, 0.98, -0.8],
    [10.2, -5.8, 1.15, 1.7],
    [11.4, -0.5, 0.95, -2.1],
    [9.4, 7.6, 1.05, 0.5]
  ];
  for (const [x, z, s, rotY] of iceShelfSpots) {
    const shelf = instantiateModel(assets, "jade_ice_shelf", s);
    shelf.position.set(x, -0.36, z);
    shelf.rotation.y = rotY;
    shelf.traverse((o) => {
      if (o instanceof THREE4.Mesh) o.castShadow = false;
    });
    group.add(shelf);
  }
  const plumSpots = [
    [-13.4, -9.2, 1.02, 0.4],
    [-13.2, -1.2, 0.95, 1.7],
    [-13, 7.6, 1.05, 2.3],
    [11.4, -8.2, 1.08, 0.9],
    [12.2, 1, 0.98, 2.1],
    [11.6, 7.8, 1.04, 1.2]
  ];
  for (const [x, z, s, rotY] of plumSpots) {
    const tree = instantiateModel(assets, "plum_tree", s);
    tree.position.set(x, Math.max(-0.25, sampleShoreHeight(x, z)) - 0.04, z);
    tree.rotation.y = rotY;
    group.add(tree);
  }
  const crystalSpots = [
    [-6.5, -2.2, 0.85, 0.5],
    [-12.6, -6.2, 0.95, 1.4],
    [-12.4, 4.2, 0.92, 2.6],
    [10.8, -6.4, 1, 0.8],
    [11.8, 6.2, 0.88, 1.9]
  ];
  for (const [x, z, s, rotY] of crystalSpots) {
    const crys = instantiateModel(assets, "ice_crystal", s);
    crys.position.set(x, Math.max(-0.25, sampleShoreHeight(x, z)) - 0.04, z);
    crys.rotation.y = rotY;
    crys.traverse((o) => {
      if (o instanceof THREE4.Mesh) o.castShadow = false;
    });
    group.add(crys);
  }
  const sockets = [];
  const socketHitMeshes = [];
  const deckY = 0.52;
  for (const s of LAKE_SOCKETS) {
    const root = new THREE4.Group();
    root.position.set(s.x, deckY, s.z);
    group.add(root);
    const pierModel = instantiateModel(assets, "lake_pier_socket", 1.04);
    root.add(pierModel);
    const runeMat = new THREE4.MeshBasicMaterial({
      color: 6809849,
      transparent: true,
      opacity: 0.88,
      side: THREE4.DoubleSide
    });
    const runeRing = new THREE4.Mesh(new THREE4.RingGeometry(0.45, 0.68, 8), runeMat);
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.035;
    root.add(runeRing);
    if (s.id >= 6) {
      const sharedAccent = new THREE4.Mesh(
        new THREE4.RingGeometry(0.73, 0.82, 8),
        new THREE4.MeshBasicMaterial({
          color: 16498468,
          transparent: true,
          opacity: 0.62,
          side: THREE4.DoubleSide
        })
      );
      sharedAccent.rotation.x = -Math.PI / 2;
      sharedAccent.position.y = 0.03;
      root.add(sharedAccent);
    }
    const hitMesh = new THREE4.Mesh(
      new THREE4.CylinderGeometry(1.22, 1.22, 1.45, 10),
      new THREE4.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.52;
    hitMesh.userData.socketId = s.id;
    root.add(hitMesh);
    sockets.push({
      id: s.id,
      root,
      hitMesh,
      runeRing,
      runeMat,
      towerGroup: null,
      deckY,
      towerMountY: 0.02,
      rangePreviewY: deckY + 0.06
    });
    socketHitMeshes.push(hitMesh);
  }
  const mistPuffs = [];
  const mistGeo = new THREE4.PlaneGeometry(5.6, 2.8);
  mistGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 20; i++) {
    const baseOpacity = 0.095 + i % 4 * 0.022;
    const mat = new THREE4.MeshBasicMaterial({
      map: assets.mistPuffTex,
      color: 13363199,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
      side: THREE4.DoubleSide
    });
    const mesh = new THREE4.Mesh(mistGeo, mat);
    const bx = -12 + i * 5.7 % 24;
    const bz = -8.5 + i * 3.9 % 17;
    mesh.position.set(bx, -0.22 + i % 3 * 0.08, bz);
    mesh.rotation.y = i * 0.43 % Math.PI;
    group.add(mesh);
    mistPuffs.push({
      mesh,
      baseX: bx,
      baseZ: bz,
      speedX: 0.24 + i % 5 * 0.06,
      phase: i * 0.85,
      baseOpacity
    });
  }
  const snowCount = 360;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 34;
    snowPositions[i * 3 + 1] = Math.random() * 16 + 0.5;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    snowSeeds[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE4.BufferGeometry();
  snowGeo.setAttribute("position", new THREE4.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE4.PointsMaterial({
    size: 0.3,
    map: haloTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: THREE4.AdditiveBlending,
    color: 15135743
  });
  const snowPoints = new THREE4.Points(snowGeo, snowMat);
  group.add(snowPoints);
  const northLaneMat = new THREE4.MeshBasicMaterial({
    color: 6809849,
    transparent: true,
    opacity: 0.72,
    side: THREE4.DoubleSide,
    depthWrite: false
  });
  const northShape = new THREE4.Shape();
  northShape.moveTo(-0.32, -0.18);
  northShape.lineTo(0, 0.24);
  northShape.lineTo(0.32, -0.18);
  northShape.lineTo(0.32, -0.02);
  northShape.lineTo(0, 0.4);
  northShape.lineTo(-0.32, -0.02);
  northShape.closePath();
  const northGeo = new THREE4.ShapeGeometry(northShape);
  northGeo.rotateX(-Math.PI / 2);
  const northMarkers = [];
  for (const frac of [0.1, 0.28, 0.48]) {
    const pt = northPreCurve.getPointAt(frac);
    const tan = northPreCurve.getTangentAt(frac).normalize();
    const m = new THREE4.Mesh(northGeo, northLaneMat);
    m.position.set(pt.x, deckY + 0.045, pt.z);
    m.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(m);
    northMarkers.push(m);
  }
  const southLaneMat = new THREE4.MeshBasicMaterial({
    color: 3462041,
    transparent: true,
    opacity: 0.72,
    side: THREE4.DoubleSide,
    depthWrite: false
  });
  const southShape = new THREE4.Shape();
  southShape.moveTo(-0.36, -0.16);
  southShape.lineTo(0.36, -0.16);
  southShape.lineTo(0.36, -0.04);
  southShape.lineTo(-0.36, -0.04);
  southShape.closePath();
  const southDiamond = new THREE4.Shape();
  southDiamond.moveTo(0, 0.04);
  southDiamond.lineTo(0.28, 0.24);
  southDiamond.lineTo(0, 0.42);
  southDiamond.lineTo(-0.28, 0.24);
  southDiamond.closePath();
  const southBarGeo = new THREE4.ShapeGeometry([southShape, southDiamond]);
  southBarGeo.rotateX(-Math.PI / 2);
  const southMarkers = [];
  for (const frac of [0.1, 0.28, 0.48]) {
    const pt = southPreCurve.getPointAt(frac);
    const tan = southPreCurve.getTangentAt(frac).normalize();
    const m = new THREE4.Mesh(southBarGeo, southLaneMat);
    m.position.set(pt.x, deckY + 0.045, pt.z);
    m.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(m);
    southMarkers.push(m);
  }
  let activeNorth = true;
  let activeSouth = false;
  let lowFxEnabled = false;
  let activeSnowCount = snowCount;
  function setLowFx(enabled) {
    lowFxEnabled = enabled;
    activeSnowCount = enabled ? Math.floor(snowCount * 0.25) : snowCount;
    snowGeo.setDrawRange(0, activeSnowCount);
    sun.castShadow = !enabled;
  }
  function setActiveLanes(lanes2) {
    activeNorth = lanes2.includes(0);
    activeSouth = lanes2.includes(1);
  }
  function getPathLength(lane) {
    return lane === 1 ? laneLengths[1] : laneLengths[0];
  }
  function samplePath(t, lane, outPos, outTan) {
    const clamped = Math.max(0, Math.min(1, t));
    const preCurve = lane === 1 ? southPreCurve : northPreCurve;
    const preLen = lane === 1 ? southPreLen : northPreLen;
    const totalLen = preLen + postLen;
    const dist = clamped * totalLen;
    if (dist <= preLen) {
      const u = preLen > 0 ? dist / preLen : 0;
      preCurve.getPointAt(u, outPos);
      preCurve.getTangentAt(u, outTan);
    } else {
      const u = postLen > 0 ? Math.min(1, (dist - preLen) / postLen) : 1;
      postCurve.getPointAt(u, outPos);
      postCurve.getTangentAt(u, outTan);
    }
    outPos.y = deckY + 0.04;
  }
  function update(dt, elapsed) {
    waterUniforms.uTime.value = elapsed;
    const pos2 = snowGeo.attributes.position;
    for (let i = 0; i < activeSnowCount; i++) {
      let x = pos2.getX(i) + Math.sin(elapsed * 0.75 + snowSeeds[i]) * dt * 0.45 + dt * 0.2;
      let y = pos2.getY(i) - dt * (1.1 + snowSeeds[i] % 0.6);
      let z = pos2.getZ(i) + Math.cos(elapsed * 0.6 + snowSeeds[i]) * dt * 0.3;
      if (y < -0.4) {
        y = 16;
        x = (Math.random() - 0.5) * 34;
        z = (Math.random() - 0.5) * 28;
      }
      if (x > 17) x = -17;
      pos2.setXYZ(i, x, y, z);
    }
    pos2.needsUpdate = true;
    const mistScale = lowFxEnabled ? 0.5 : 1;
    for (const m of mistPuffs) {
      const span = 26;
      const dx = (elapsed * m.speedX + m.baseX + 13) % span - 13;
      m.mesh.position.x = dx;
      m.mesh.position.z = m.baseZ + Math.sin(elapsed * 0.28 + m.phase) * 0.65;
      const mat = m.mesh.material;
      const edgeFade = 1 - THREE4.MathUtils.smoothstep(Math.abs(dx), 9.5, 13);
      mat.opacity = m.baseOpacity * mistScale * (0.75 + 0.25 * Math.sin(elapsed * 0.6 + m.phase)) * edgeFade;
    }
    const nPulse = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
    northLaneMat.opacity = activeNorth ? 0.45 + nPulse * 0.42 : 0.16;
    southLaneMat.opacity = activeSouth ? 0.45 + nPulse * 0.42 : 0.16;
    for (let i = 0; i < northMarkers.length; i++) {
      northMarkers[i].scale.setScalar(activeNorth ? 1 + 0.08 * Math.sin(elapsed * 4 - i * 0.7) : 0.9);
    }
    for (let i = 0; i < southMarkers.length; i++) {
      southMarkers[i].scale.setScalar(activeSouth ? 1 + 0.08 * Math.sin(elapsed * 4 - i * 0.7) : 0.9);
    }
    corePointLight.intensity = 14 + Math.sin(elapsed * 4) * 1.6 + Math.sin(elapsed * 6.8) * 0.8;
    pavilionLight.intensity = 16.5 + Math.sin(elapsed * 3.5 + 1) * 1.4;
    for (let i = 0; i < spawnLights.length; i++) {
      spawnLights[i].intensity = 10.5 + Math.sin(elapsed * 2.6 + i) * 1.6;
    }
    for (const s of sockets) {
      if (!s.towerGroup) {
        s.runeRing.rotation.z = elapsed * 0.55;
        s.runeMat.opacity = 0.62 + Math.sin(elapsed * 3 + s.id) * 0.26;
      }
    }
  }
  function dispose() {
    scene.remove(group);
    group.traverse((obj) => {
      if (obj instanceof THREE4.Mesh || obj instanceof THREE4.Points || obj instanceof THREE4.Sprite) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m?.dispose();
        }
      }
    });
  }
  return {
    group,
    sockets,
    socketHitMeshes,
    corePointLight,
    update,
    setLowFx,
    setActiveLanes,
    getPathLength,
    samplePath,
    getSocketBaseY: () => deckY,
    dispose
  };
}

// src/plumPassWorld.ts
import * as THREE5 from "three";
function createSoftGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.45, "rgba(255, 232, 200, 0.72)");
  grad.addColorStop(1, "rgba(255, 210, 160, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE5.CanvasTexture(canvas);
  tex.colorSpace = THREE5.SRGBColorSpace;
  return tex;
}
function createLightSpillTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "rgba(255, 185, 105, 0.65)");
  grad.addColorStop(0.55, "rgba(255, 168, 82, 0.22)");
  grad.addColorStop(1, "rgba(255, 150, 65, 0.0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(46, 0);
  ctx.lineTo(82, 0);
  ctx.lineTo(124, 128);
  ctx.lineTo(4, 128);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE5.CanvasTexture(canvas);
  tex.colorSpace = THREE5.SRGBColorSpace;
  return tex;
}
function createPassSkyDome() {
  const geo = new THREE5.SphereGeometry(95, 28, 18);
  const mat = new THREE5.ShaderMaterial({
    side: THREE5.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE5.Color(726310) },
      uMid: { value: new THREE5.Color(1780806) },
      uHorizon: { value: new THREE5.Color(3294818) },
      uAmberGlow: { value: new THREE5.Color(8144188) }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uAmberGlow;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.45, 0.68, h));
        col = mix(col, uZenith, smoothstep(0.68, 0.98, h));
        float eastWarm = smoothstep(-0.05, 0.92, vDir.x) * smoothstep(0.70, 0.42, h);
        col = mix(col, uAmberGlow, eastWarm * 0.38);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE5.Mesh(geo, mat);
}
var HEIGHT_ANCHORS = [
  ...PASS_EAST_PRE_WAYPOINTS.map((p) => ({ x: p.x, y: p.y, z: p.z, w: 1.7 })),
  ...PASS_WEST_PRE_WAYPOINTS.map((p) => ({ x: p.x, y: p.y, z: p.z, w: 1.8 })),
  ...PASS_POST_WAYPOINTS.map((p) => ({ x: p.x, y: p.y, z: p.z, w: 1.8 })),
  ...PASS_SOCKETS.map((s) => ({ x: s.x, y: s.y, z: s.z, w: 1.9 })),
  // High rocky flanks around the Northern courtyard & Western ravine lips
  { x: -12.8, y: 2.35, z: -8.8, w: 1.3 },
  { x: -7.5, y: 2.25, z: -8.5, w: 1.2 },
  { x: 10.8, y: 1.85, z: -8.6, w: 1.2 },
  { x: 11.4, y: 1.35, z: -2.5, w: 1.1 },
  { x: -12.6, y: 1.85, z: 0.4, w: 1.1 },
  { x: -7.8, y: 1.55, z: 1.8, w: 1 },
  { x: -9.8, y: 1.75, z: 8.8, w: 1.2 },
  { x: -2.4, y: 1.45, z: 9.2, w: 1.2 },
  { x: 11.4, y: 0.12, z: 7.4, w: 1.2 }
];
function distToSegmentSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
  const cx = ax + dx * t;
  const cz = az + dz * t;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}
function getWestRavineDistance(x, z) {
  let minD2 = 999;
  for (let i = 0; i < PASS_WEST_PRE_WAYPOINTS.length - 1; i++) {
    const a = PASS_WEST_PRE_WAYPOINTS[i];
    const b = PASS_WEST_PRE_WAYPOINTS[i + 1];
    const d2 = distToSegmentSq(x, z, a.x, a.z, b.x, b.z);
    if (d2 < minD2) minD2 = d2;
  }
  return Math.sqrt(minD2);
}
function samplePassHeight(x, z) {
  let sumW = 0;
  let sumY = 0;
  for (const a of HEIGHT_ANCHORS) {
    const dx = x - a.x;
    const dz = z - a.z;
    const d2 = dx * dx + dz * dz + 0.34;
    const weight = a.w / (d2 * d2);
    sumW += weight;
    sumY += weight * a.y;
  }
  let y = sumW > 0 ? sumY / sumW : 0;
  if (x < 3.4 && z > 1.8) {
    const rDist = getWestRavineDistance(x, z);
    if (rDist > 1.25 && rDist < 3.3) {
      const bankFactor = Math.sin((rDist - 1.25) / 2.05 * Math.PI);
      let nearSocket = false;
      for (const s of PASS_SOCKETS) {
        const sd2 = (x - s.x) * (x - s.x) + (z - s.z) * (z - s.z);
        if (sd2 < 3.6) {
          nearSocket = true;
          break;
        }
      }
      if (!nearSocket) {
        y += Math.max(0, bankFactor) * 0.62;
      }
    }
  }
  return y;
}
function buildPassTerrainAndCliffs(assets, curves, lanternCoords) {
  const g = new THREE5.Group();
  const width = 30.8;
  const depth = 23.6;
  const segX = 68;
  const segZ = 54;
  const roadSamples = [];
  for (const c of curves) {
    for (let i = 0; i <= 140; i++) {
      roadSamples.push(c.getPointAt(i / 140));
    }
  }
  const geo = new THREE5.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos2 = geo.attributes.position;
  for (let i = 0; i < pos2.count; i++) {
    const x = pos2.getX(i);
    const z = pos2.getZ(i);
    let y = samplePassHeight(x, z);
    let minD2 = 999;
    let nearestY = y;
    for (const p of roadSamples) {
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) {
        minD2 = d2;
        nearestY = p.y;
      }
    }
    const dist = Math.sqrt(minD2);
    if (dist < 1.62) {
      const f = Math.max(0, 1 - dist / 1.62);
      const targetRoadBed = nearestY - 0.14;
      y = THREE5.MathUtils.lerp(y, Math.min(y - 0.25, targetRoadBed), Math.pow(f, 0.65));
    }
    for (const s of PASS_SOCKETS) {
      const sDist = Math.hypot(x - s.x, z - s.z);
      if (sDist < 1.45) {
        const sf = Math.max(0, 1 - sDist / 1.45);
        y = THREE5.MathUtils.lerp(y, s.y - 0.04, Math.pow(sf, 0.7));
      }
    }
    const edgeDist = Math.max(Math.abs(x) / (width * 0.5), Math.abs(z) / (depth * 0.5));
    if (edgeDist > 0.89) {
      y -= (edgeDist - 0.89) * 1.45;
    }
    pos2.setY(i, y);
  }
  geo.computeVertexNormals();
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos2.count * 3);
  const cSlateShadow = new THREE5.Color(8165304);
  const cApricotSnow = new THREE5.Color(16178888);
  const cDryStone = new THREE5.Color(5398128);
  const tmpCol = new THREE5.Color();
  for (let i = 0; i < pos2.count; i++) {
    const x = pos2.getX(i);
    const z = pos2.getZ(i);
    const ny = norm.getY(i);
    let warmFactor = 0;
    for (const lp of lanternCoords) {
      const dx = x - lp.x;
      const dz = z - lp.y;
      const d2 = dx * dx + dz * dz;
      warmFactor += Math.exp(-d2 / 8.5);
    }
    const gateDx = x - 8.8;
    const gateDz = z - 2.6;
    warmFactor += Math.exp(-(gateDx * gateDx + gateDz * gateDz) / 14) * 0.95;
    warmFactor = Math.min(1, warmFactor * 0.72);
    const snowColor = tmpCol.copy(cSlateShadow).lerp(cApricotSnow, warmFactor);
    const slopeBlend = THREE5.MathUtils.smoothstep(ny, 0.62, 0.88);
    snowColor.lerp(cDryStone, 1 - slopeBlend);
    colors[i * 3] = snowColor.r;
    colors[i * 3 + 1] = snowColor.g;
    colors[i * 3 + 2] = snowColor.b;
  }
  geo.setAttribute("color", new THREE5.BufferAttribute(colors, 3));
  const terrainMat = new THREE5.MeshStandardMaterial({
    map: assets.snowTex.map,
    normalMap: assets.snowTex.normalMap,
    normalScale: new THREE5.Vector2(0.45, 0.45),
    roughnessMap: assets.snowTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.01,
    vertexColors: true
  });
  const terrainMesh = new THREE5.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  g.add(terrainMesh);
  const skirtGeo = new THREE5.BoxGeometry(width + 0.35, 5.4, depth + 0.35, 16, 2, 12);
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    if (y > 0) {
      sPos.setY(i, samplePassHeight(x, z) - 0.45);
    } else {
      sPos.setY(i, -4.5);
      sPos.setX(i, x * 0.93);
      sPos.setZ(i, z * 0.93);
    }
  }
  skirtGeo.computeVertexNormals();
  const skirtMat = new THREE5.MeshStandardMaterial({
    map: assets.passGraniteTex.map,
    normalMap: assets.passGraniteTex.normalMap,
    normalScale: new THREE5.Vector2(0.95, 0.95),
    roughnessMap: assets.passGraniteTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.04,
    color: 7503761
  });
  const skirtMesh = new THREE5.Mesh(skirtGeo, skirtMat);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  g.add(skirtMesh);
  const plinthBase = new THREE5.Mesh(
    new THREE5.BoxGeometry(width * 0.94, 0.65, depth * 0.94),
    new THREE5.MeshStandardMaterial({ color: 1383206, roughness: 0.68, metalness: 0.18 })
  );
  plinthBase.position.y = -4.75;
  plinthBase.receiveShadow = true;
  g.add(plinthBase);
  return g;
}
function buildSteppedStoneRoadsAndCourtyard(assets, eastCurve, westCurve, postCurve) {
  const g = new THREE5.Group();
  const up = new THREE5.Vector3(0, 1, 0);
  const roadMat = new THREE5.MeshStandardMaterial({
    map: assets.roadTex.map,
    normalMap: assets.roadTex.normalMap,
    normalScale: new THREE5.Vector2(1, 1),
    roughnessMap: assets.roadTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.04,
    color: 10793150
  });
  const graniteMat = new THREE5.MeshStandardMaterial({
    map: assets.passGraniteTex.map,
    normalMap: assets.passGraniteTex.normalMap,
    normalScale: new THREE5.Vector2(0.9, 0.9),
    roughnessMap: assets.passGraniteTex.roughnessMap,
    roughness: 0.84,
    metalness: 0.04,
    color: 10135221
  });
  const timberMat = new THREE5.MeshStandardMaterial({
    map: assets.darkTimberTex.map,
    normalMap: assets.darkTimberTex.normalMap,
    normalScale: new THREE5.Vector2(0.85, 0.85),
    roughness: 0.78,
    metalness: 0.05,
    color: 10134192
  });
  const charcoalMat = new THREE5.MeshStandardMaterial({
    map: assets.charcoalTileTex.map,
    normalMap: assets.charcoalTileTex.normalMap,
    normalScale: new THREE5.Vector2(0.95, 0.95),
    roughness: 0.68,
    metalness: 0.08,
    color: 10134706
  });
  const snowEdgeMat = new THREE5.MeshStandardMaterial({
    color: 14411506,
    roughness: 0.88,
    metalness: 0.01
  });
  const stairMatrices = [];
  const jointMatrices = [];
  const railPostMatrices = [];
  const railBarMatrices = [];
  const snowEdgeMatrices = [];
  const dummy = new THREE5.Object3D();
  const curveSpecs = [
    { curve: eastCurve, halfW: 1.08, isRavine: false },
    { curve: westCurve, halfW: 0.82, isRavine: true },
    { curve: postCurve, halfW: 1.24, isRavine: false }
  ];
  const mergePt = new THREE5.Vector3(PASS_MERGE_POINT.x, PASS_MERGE_POINT.y, PASS_MERGE_POINT.z);
  for (const spec of curveSpecs) {
    const { curve, halfW, isRavine } = spec;
    const len = curve.getLength();
    const samples = Math.max(32, Math.round(len * 4.5));
    const positions = [];
    const uvs = [];
    const indices = [];
    const curbPos = [];
    const curbIdx = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const right = new THREE5.Vector3().crossVectors(tan, up).normalize();
      const lx = pt.x - right.x * halfW;
      const lz = pt.z - right.z * halfW;
      const rx = pt.x + right.x * halfW;
      const rz = pt.z + right.z * halfW;
      const roadY = pt.y + 0.09;
      positions.push(lx, roadY, lz, rx, roadY, rz);
      const vCoord = t * len / 2;
      uvs.push(0, vCoord, 1, vCoord);
      if (i < samples) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
      const curbOut = halfW + (isRavine ? 0.14 : 0.18);
      for (const side of [-1, 1]) {
        const p1x = pt.x + right.x * halfW * side;
        const p1z = pt.z + right.z * halfW * side;
        const p2x = pt.x + right.x * curbOut * side;
        const p2z = pt.z + right.z * curbOut * side;
        curbPos.push(p1x, roadY + 0.08, p1z, p2x, roadY - 0.34, p2z);
      }
      if (i < samples) {
        const lBase = i * 4;
        curbIdx.push(lBase, lBase + 4, lBase + 1, lBase + 1, lBase + 4, lBase + 5);
        const rBase = i * 4 + 2;
        curbIdx.push(rBase + 1, rBase + 5, rBase, rBase, rBase + 5, rBase + 4);
      }
    }
    const roadGeo = new THREE5.BufferGeometry();
    roadGeo.setAttribute("position", new THREE5.Float32BufferAttribute(positions, 3));
    roadGeo.setAttribute("uv", new THREE5.Float32BufferAttribute(uvs, 2));
    roadGeo.setIndex(indices);
    roadGeo.computeVertexNormals();
    const roadMesh = new THREE5.Mesh(roadGeo, isRavine ? graniteMat : roadMat);
    roadMesh.receiveShadow = true;
    g.add(roadMesh);
    const curbGeo = new THREE5.BufferGeometry();
    curbGeo.setAttribute("position", new THREE5.Float32BufferAttribute(curbPos, 3));
    curbGeo.setIndex(curbIdx);
    curbGeo.computeVertexNormals();
    const curbMesh = new THREE5.Mesh(
      curbGeo,
      new THREE5.MeshStandardMaterial({ color: isRavine ? 3291978 : 3884374, roughness: 0.84, side: THREE5.DoubleSide })
    );
    curbMesh.castShadow = true;
    curbMesh.receiveShadow = true;
    g.add(curbMesh);
    const stepSpacing = 0.56;
    const stepCount = Math.max(4, Math.floor(len / stepSpacing));
    for (let i = 1; i < stepCount; i++) {
      const t = i / stepCount;
      const pt = curve.getPointAt(t);
      if (pt.distanceTo(mergePt) < 1.15 && !isRavine) continue;
      const tan = curve.getTangentAt(t).normalize();
      const yaw = Math.atan2(tan.x, tan.z);
      if (tan.y < -0.045) {
        dummy.position.set(pt.x, pt.y + 0.11, pt.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(halfW * 1.9, 1, 1);
        dummy.updateMatrix();
        stairMatrices.push(dummy.matrix.clone());
      } else if (i % 2 === 0) {
        dummy.position.set(pt.x, pt.y + 0.098, pt.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(halfW * 1.92, 1, 1);
        dummy.updateMatrix();
        jointMatrices.push(dummy.matrix.clone());
      }
    }
    if (!isRavine) {
      const bayCount = Math.max(3, Math.round(len / 2.2));
      const prevOuter = new THREE5.Vector3();
      let hasPrev = false;
      for (let i = 0; i <= bayCount; i++) {
        const t = i / bayCount;
        const pt = curve.getPointAt(t);
        if (pt.distanceTo(mergePt) < 1.45) {
          hasPrev = false;
          continue;
        }
        const tan = curve.getTangentAt(t).normalize();
        const right = new THREE5.Vector3().crossVectors(tan, up).normalize();
        const yaw = Math.atan2(tan.x, tan.z);
        const outer = pt.clone().addScaledVector(right, halfW + 0.08);
        dummy.position.set(outer.x, pt.y + 0.25, outer.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        railPostMatrices.push(dummy.matrix.clone());
        dummy.position.set(outer.x, pt.y + 0.44, outer.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        snowEdgeMatrices.push(dummy.matrix.clone());
        if (hasPrev) {
          const segLen = prevOuter.distanceTo(outer);
          if (segLen > 0.25 && segLen < 3.5) {
            const mid = new THREE5.Vector3().addVectors(prevOuter, outer).multiplyScalar(0.5);
            const dir = new THREE5.Vector3().subVectors(outer, prevOuter);
            const pitch = Math.atan2(-dir.y, Math.hypot(dir.x, dir.z));
            const rYaw = Math.atan2(dir.x, dir.z);
            dummy.position.set(mid.x, mid.y + 0.35, mid.z);
            dummy.rotation.set(pitch, rYaw, 0);
            dummy.scale.set(1, 1, segLen);
            dummy.updateMatrix();
            railBarMatrices.push(dummy.matrix.clone());
          }
        }
        prevOuter.copy(outer);
        hasPrev = true;
      }
    }
  }
  const plaza = new THREE5.Mesh(new THREE5.CylinderGeometry(1.75, 1.92, 0.24, 12), roadMat);
  plaza.position.set(PASS_MERGE_POINT.x, PASS_MERGE_POINT.y + 0.02, PASS_MERGE_POINT.z);
  plaza.receiveShadow = true;
  plaza.castShadow = true;
  g.add(plaza);
  const wallPlacements = [
    // [x, z, len, rotY, thickness]
    // First Dry-Stone Watch Pocket (around x: 7.8, z: -5.2)
    [9.6, -5.2, 3.6, 0, 0.62],
    [6.6, -8.2, 3.8, Math.PI * 0.45, 0.62],
    // Second Dry-Stone Watch Pocket (around x: -1.8, z: 0.5)
    [-4.3, 0.1, 3, 0.15, 0.56],
    [-1.4, 3.1, 2.2, Math.PI * 0.48, 0.54],
    // Cinnabar Gate Flanking Courtyard Wing Walls
    [10.4, -0.8, 3.2, 0, 0.7],
    [10.4, 6.2, 3.4, 0, 0.7],
    // Upper Northern Terrace Backdrop Wall
    [1.2, -10.3, 6.8, Math.PI * 0.5, 0.64]
  ];
  for (const [wx, wz, wlen, rotY, thick] of wallPlacements) {
    const wy = samplePassHeight(wx, wz);
    const wallGroup = new THREE5.Group();
    wallGroup.position.set(wx, wy, wz);
    wallGroup.rotation.y = rotY;
    const stoneBody = new THREE5.Mesh(new THREE5.BoxGeometry(thick, 1.15, wlen), graniteMat);
    stoneBody.position.y = 0.52;
    stoneBody.castShadow = true;
    stoneBody.receiveShadow = true;
    wallGroup.add(stoneBody);
    const tileCoping = new THREE5.Mesh(new THREE5.BoxGeometry(thick + 0.24, 0.18, wlen + 0.16), charcoalMat);
    tileCoping.position.y = 1.16;
    tileCoping.castShadow = true;
    tileCoping.receiveShadow = true;
    wallGroup.add(tileCoping);
    const wallSnow = new THREE5.Mesh(new THREE5.BoxGeometry(thick + 0.12, 0.075, wlen + 0.04), snowEdgeMat);
    wallSnow.position.y = 1.28;
    wallSnow.receiveShadow = true;
    wallGroup.add(wallSnow);
    g.add(wallGroup);
  }
  const addInstanced = (geo, mat, mats, cast = true) => {
    if (mats.length === 0) return;
    const im = new THREE5.InstancedMesh(geo, mat, mats.length);
    for (let i = 0; i < mats.length; i++) {
      im.setMatrixAt(i, mats[i]);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = cast;
    im.receiveShadow = true;
    g.add(im);
  };
  addInstanced(new THREE5.BoxGeometry(1, 0.1, 0.34), graniteMat, stairMatrices, true);
  addInstanced(new THREE5.BoxGeometry(1, 0.05, 0.1), graniteMat, jointMatrices, false);
  addInstanced(new THREE5.BoxGeometry(0.11, 0.38, 0.11), timberMat, railPostMatrices, true);
  addInstanced(new THREE5.BoxGeometry(0.065, 0.065, 1), timberMat, railBarMatrices, true);
  addInstanced(new THREE5.BoxGeometry(0.14, 0.045, 0.14), snowEdgeMat, snowEdgeMatrices, false);
  return g;
}
function createPlumPassWorld(scene, assets) {
  const group = new THREE5.Group();
  scene.add(group);
  scene.fog = new THREE5.FogExp2(1318964, 0.011);
  group.add(createPassSkyDome());
  const hemi = new THREE5.HemisphereLight(10799340, 2504010, 1.38);
  group.add(hemi);
  const sun = new THREE5.DirectionalLight(14478335, 2.28);
  sun.position.set(-15, 25, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 62;
  sun.shadow.camera.left = -17;
  sun.shadow.camera.right = 17;
  sun.shadow.camera.top = 15;
  sun.shadow.camera.bottom = -15;
  sun.shadow.bias = -6e-4;
  sun.target.position.set(0, 0.3, -0.5);
  group.add(sun);
  group.add(sun.target);
  const rim = new THREE5.DirectionalLight(8170200, 0.65);
  rim.position.set(16, 11, -18);
  group.add(rim);
  const eastPreCurve = new THREE5.CatmullRomCurve3(
    PASS_EAST_PRE_WAYPOINTS.map((p) => new THREE5.Vector3(p.x, p.y, p.z)),
    false,
    "centripetal",
    0.25
  );
  const westPreCurve = new THREE5.CatmullRomCurve3(
    PASS_WEST_PRE_WAYPOINTS.map((p) => new THREE5.Vector3(p.x, p.y, p.z)),
    false,
    "centripetal",
    0.25
  );
  const postCurve = new THREE5.CatmullRomCurve3(
    PASS_POST_WAYPOINTS.map((p) => new THREE5.Vector3(p.x, p.y, p.z)),
    false,
    "centripetal",
    0.25
  );
  const eastPreLen = eastPreCurve.getLength();
  const westPreLen = westPreCurve.getLength();
  const postLen = postCurve.getLength();
  const laneLengths = [eastPreLen + postLen, westPreLen + postLen];
  const lanternSpots = [
    [2.2, -9.2, 0.15],
    [8.6, -4.4, -0.5],
    [3, -4.4, 0.2],
    [-2.8, 1.4, 0.8],
    [4.4, 3.9, 0],
    [8.2, 4.1, 0]
  ];
  const lanternCoords = lanternSpots.map(([x, z]) => new THREE5.Vector2(x, z));
  group.add(buildPassTerrainAndCliffs(assets, [eastPreCurve, westPreCurve, postCurve], lanternCoords));
  group.add(buildSteppedStoneRoadsAndCourtyard(assets, eastPreCurve, westPreCurve, postCurve));
  const glowTex = createSoftGlowTexture();
  for (const [lx, lz, rotY] of lanternSpots) {
    const ly = samplePassHeight(lx, lz);
    const post = instantiateModel(assets, "pass_lantern_post", 0.96);
    post.position.set(lx, ly - 0.02, lz);
    post.rotation.y = rotY;
    group.add(post);
    const halo = new THREE5.Sprite(
      new THREE5.SpriteMaterial({
        map: glowTex,
        color: 16762504,
        transparent: true,
        opacity: 0.42,
        blending: THREE5.AdditiveBlending,
        depthWrite: false
      })
    );
    halo.scale.set(1.75, 1.75, 1);
    halo.position.set(lx, ly + 1.18, lz);
    group.add(halo);
  }
  const eastStart = PASS_EAST_PRE_WAYPOINTS[0];
  const eastArch = instantiateModel(assets, "pass_spawn_arch", 1.05);
  eastArch.position.set(eastStart.x - 0.35, eastStart.y - 0.04, eastStart.z);
  eastArch.rotation.y = 0.08;
  group.add(eastArch);
  const eastLight = new THREE5.PointLight(3718648, 10, 9, 1.5);
  eastLight.position.set(eastStart.x + 0.5, eastStart.y + 1.6, eastStart.z);
  group.add(eastLight);
  const westStart = PASS_WEST_PRE_WAYPOINTS[0];
  const westArch = instantiateModel(assets, "pass_spawn_arch", 0.94);
  westArch.position.set(westStart.x - 0.3, westStart.y - 0.04, westStart.z);
  westArch.rotation.y = -0.18;
  group.add(westArch);
  const flankLight = new THREE5.PointLight(16347926, 12, 10, 1.5);
  flankLight.position.set(westStart.x + 0.8, westStart.y + 1.65, westStart.z);
  group.add(flankLight);
  const flankHaloMat = new THREE5.SpriteMaterial({
    map: glowTex,
    color: 16347926,
    transparent: true,
    opacity: 0.38,
    blending: THREE5.AdditiveBlending,
    depthWrite: false
  });
  const flankHalo = new THREE5.Sprite(flankHaloMat);
  flankHalo.scale.set(2.9, 2.9, 1);
  flankHalo.position.set(westStart.x + 0.2, westStart.y + 1.35, westStart.z);
  group.add(flankHalo);
  const flankChevronMat = new THREE5.MeshBasicMaterial({
    color: 16486972,
    transparent: true,
    opacity: 0.45,
    side: THREE5.DoubleSide,
    depthWrite: false
  });
  const chevronShape = new THREE5.Shape();
  chevronShape.moveTo(-0.34, -0.22);
  chevronShape.lineTo(0, 0.14);
  chevronShape.lineTo(0.34, -0.22);
  chevronShape.lineTo(0.34, -0.02);
  chevronShape.lineTo(0, 0.34);
  chevronShape.lineTo(-0.34, -0.02);
  chevronShape.closePath();
  const chevronGeo = new THREE5.ShapeGeometry(chevronShape);
  chevronGeo.rotateX(-Math.PI / 2);
  const chevronFracs = [0.1, 0.26, 0.44, 0.64];
  const flankChevrons = [];
  for (const frac of chevronFracs) {
    const pt = westPreCurve.getPointAt(frac);
    const tan = westPreCurve.getTangentAt(frac).normalize();
    const chev = new THREE5.Mesh(chevronGeo, flankChevronMat);
    chev.position.set(pt.x, pt.y + 0.125, pt.z);
    chev.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(chev);
    flankChevrons.push(chev);
  }
  const pEnd = PASS_POST_WAYPOINTS[PASS_POST_WAYPOINTS.length - 1];
  const coreGate = instantiateModel(assets, "pass_cinnabar_gate", 1.12);
  coreGate.position.set(pEnd.x + 0.45, pEnd.y - 0.04, pEnd.z);
  coreGate.rotation.y = -0.28;
  group.add(coreGate);
  const corePointLight = new THREE5.PointLight(16756034, 24, 15.5, 1.42);
  corePointLight.position.set(pEnd.x - 1.15, pEnd.y + 2.35, pEnd.z);
  group.add(corePointLight);
  const pocketWarmLight = new THREE5.PointLight(16758892, 9, 12, 1.5);
  pocketWarmLight.position.set(2, 2.5, -4.5);
  group.add(pocketWarmLight);
  const beamTex = createLightSpillTexture();
  const beamMat = new THREE5.MeshBasicMaterial({
    map: beamTex,
    color: 16759402,
    transparent: true,
    opacity: 0.28,
    blending: THREE5.AdditiveBlending,
    depthWrite: false,
    side: THREE5.DoubleSide
  });
  for (const bzOff of [-0.95, 0.95]) {
    const beam = new THREE5.Mesh(new THREE5.PlaneGeometry(2.3, 4.2), beamMat);
    beam.position.set(pEnd.x - 1.7, pEnd.y + 1.35, pEnd.z + bzOff * 0.72);
    beam.rotation.order = "YXZ";
    beam.rotation.y = -Math.PI * 0.5;
    beam.rotation.x = 0.78;
    group.add(beam);
  }
  const roadSpill = new THREE5.Sprite(
    new THREE5.SpriteMaterial({
      map: glowTex,
      color: 16757596,
      transparent: true,
      opacity: 0.48,
      blending: THREE5.AdditiveBlending,
      depthWrite: false
    })
  );
  roadSpill.scale.set(4.6, 4.6, 1);
  roadSpill.position.set(pEnd.x - 0.35, pEnd.y + 2.05, pEnd.z);
  group.add(roadSpill);
  const plumSpots = [
    [-9.2, -7.8, 1.08, 0.35],
    [-4.8, -8.9, 0.96, 1.4],
    [7.8, -8.5, 1.12, -0.7],
    [11.3, -4.6, 1.05, -2.2],
    [-11.8, -0.8, 1.02, 0.9],
    [-9.6, 8.6, 1.08, 2.3],
    [-4.2, 8.9, 0.98, 1.7],
    [11.2, 6.8, 1.15, -1.3],
    [8.2, -1.6, 0.88, 0.6]
  ];
  for (const [x, z, s, rotY] of plumSpots) {
    const spray = instantiateModel(assets, "pass_plum_spray", s);
    spray.position.set(x, samplePassHeight(x, z) - 0.06, z);
    spray.rotation.y = rotY;
    group.add(spray);
  }
  const sockets = [];
  const socketHitMeshes = [];
  for (const s of PASS_SOCKETS) {
    const groundY = samplePassHeight(s.x, s.z);
    const root = new THREE5.Group();
    root.position.set(s.x, groundY, s.z);
    group.add(root);
    const plinth = instantiateModel(assets, "pass_pier_socket", 1.02);
    root.add(plinth);
    const runeMat = new THREE5.MeshBasicMaterial({
      color: s.id === 4 || s.id === 5 ? 16486972 : s.id >= 6 ? 16498468 : 6809849,
      transparent: true,
      opacity: 0.85,
      side: THREE5.DoubleSide
    });
    const runeRing = new THREE5.Mesh(new THREE5.RingGeometry(0.45, 0.68, 8), runeMat);
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.035;
    root.add(runeRing);
    const hitMesh = new THREE5.Mesh(
      new THREE5.CylinderGeometry(1.2, 1.2, 1.45, 10),
      new THREE5.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.55;
    hitMesh.userData.socketId = s.id;
    root.add(hitMesh);
    sockets.push({
      id: s.id,
      root,
      hitMesh,
      runeRing,
      runeMat,
      towerGroup: null,
      deckY: groundY,
      towerMountY: 0.02,
      rangePreviewY: groundY + 0.06
    });
    socketHitMeshes.push(hitMesh);
  }
  const snowCount = 240;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 32;
    snowPos[i * 3 + 1] = Math.random() * 15 + 0.5;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 26;
    snowSeeds[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE5.BufferGeometry();
  snowGeo.setAttribute("position", new THREE5.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE5.Points(
    snowGeo,
    new THREE5.PointsMaterial({
      size: 0.28,
      map: glowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE5.AdditiveBlending,
      color: 15265784
    })
  );
  group.add(snowPoints);
  const petalCount = 55;
  const petalPos = new Float32Array(petalCount * 3);
  const petalSeeds = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i++) {
    petalPos[i * 3] = (Math.random() - 0.5) * 28;
    petalPos[i * 3 + 1] = Math.random() * 11 + 0.8;
    petalPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
    petalSeeds[i] = Math.random() * Math.PI * 2;
  }
  const petalGeo = new THREE5.BufferGeometry();
  petalGeo.setAttribute("position", new THREE5.BufferAttribute(petalPos, 3));
  const petalPoints = new THREE5.Points(
    petalGeo,
    new THREE5.PointsMaterial({
      size: 0.22,
      map: glowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      color: 14753096
    })
  );
  group.add(petalPoints);
  const eastLaneMat = new THREE5.MeshBasicMaterial({
    color: 8246268,
    transparent: true,
    opacity: 0.65,
    side: THREE5.DoubleSide,
    depthWrite: false
  });
  const eastBracket = new THREE5.Shape();
  eastBracket.moveTo(-0.34, -0.14);
  eastBracket.lineTo(-0.12, -0.14);
  eastBracket.lineTo(-0.12, 0.08);
  eastBracket.lineTo(0.12, 0.08);
  eastBracket.lineTo(0.12, -0.14);
  eastBracket.lineTo(0.34, -0.14);
  eastBracket.lineTo(0.34, 0.24);
  eastBracket.lineTo(-0.34, 0.24);
  eastBracket.closePath();
  const eastTip = new THREE5.Shape();
  eastTip.moveTo(-0.22, 0.28);
  eastTip.lineTo(0.22, 0.28);
  eastTip.lineTo(0, 0.48);
  eastTip.closePath();
  const eastMarkerGeo = new THREE5.ShapeGeometry([eastBracket, eastTip]);
  eastMarkerGeo.rotateX(-Math.PI / 2);
  const eastMarkers = [];
  for (const frac of [0.06, 0.16, 0.27]) {
    const pt = eastPreCurve.getPointAt(frac);
    const tan = eastPreCurve.getTangentAt(frac).normalize();
    const m = new THREE5.Mesh(eastMarkerGeo, eastLaneMat);
    m.position.set(pt.x, pt.y + 0.115, pt.z);
    m.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(m);
    eastMarkers.push(m);
  }
  let flankMode = "dormant";
  let activeEast = true;
  let activeWest = false;
  let activeSnowCount = snowCount;
  let activePetalCount = petalCount;
  function setLowFx(enabled) {
    activeSnowCount = enabled ? Math.floor(snowCount * 0.25) : snowCount;
    activePetalCount = enabled ? Math.floor(petalCount * 0.3) : petalCount;
    snowGeo.setDrawRange(0, activeSnowCount);
    petalGeo.setDrawRange(0, activePetalCount);
    sun.castShadow = !enabled;
  }
  function setActiveLanes(lanes2) {
    activeEast = lanes2.includes(0);
    activeWest = lanes2.includes(1);
  }
  function setFlankWarningState(mode) {
    flankMode = mode;
    if (mode === "dormant") {
      flankChevronMat.color.setHex(16096779);
      flankHaloMat.color.setHex(16096779);
      flankLight.color.setHex(16096779);
    } else {
      flankChevronMat.color.setHex(16478597);
      flankHaloMat.color.setHex(16007006);
      flankLight.color.setHex(16007006);
    }
  }
  function getPathLength(lane) {
    return lane === 1 ? laneLengths[1] : laneLengths[0];
  }
  function samplePath(t, lane, outPos, outTan) {
    const clamped = Math.max(0, Math.min(1, t));
    const preCurve = lane === 1 ? westPreCurve : eastPreCurve;
    const preLen = lane === 1 ? westPreLen : eastPreLen;
    const totalLen = preLen + postLen;
    const dist = clamped * totalLen;
    if (dist <= preLen) {
      const u = preLen > 0 ? dist / preLen : 0;
      preCurve.getPointAt(u, outPos);
      preCurve.getTangentAt(u, outTan);
    } else {
      const u = postLen > 0 ? Math.min(1, (dist - preLen) / postLen) : 1;
      postCurve.getPointAt(u, outPos);
      postCurve.getTangentAt(u, outTan);
    }
    outPos.y += 0.11;
  }
  function update(dt, elapsed) {
    const sAttr = snowGeo.attributes.position;
    for (let i = 0; i < activeSnowCount; i++) {
      let x = sAttr.getX(i) + Math.sin(elapsed * 0.7 + snowSeeds[i]) * dt * 0.42 + dt * 0.18;
      let y = sAttr.getY(i) - dt * (1.05 + snowSeeds[i] % 0.55);
      let z = sAttr.getZ(i) + Math.cos(elapsed * 0.55 + snowSeeds[i]) * dt * 0.28;
      if (y < -0.4) {
        y = 15;
        x = (Math.random() - 0.5) * 32;
        z = (Math.random() - 0.5) * 26;
      }
      if (x > 16) x = -16;
      sAttr.setXYZ(i, x, y, z);
    }
    sAttr.needsUpdate = true;
    const pAttr = petalGeo.attributes.position;
    for (let i = 0; i < activePetalCount; i++) {
      let x = pAttr.getX(i) + Math.sin(elapsed * 1.4 + petalSeeds[i]) * dt * 0.65 + dt * 0.35;
      let y = pAttr.getY(i) - dt * (0.75 + petalSeeds[i] % 0.35);
      let z = pAttr.getZ(i) + Math.cos(elapsed * 1.1 + petalSeeds[i]) * dt * 0.45;
      if (y < 0) {
        y = 11.5;
        x = (Math.random() - 0.5) * 28;
        z = (Math.random() - 0.5) * 22;
      }
      if (x > 14) x = -14;
      pAttr.setXYZ(i, x, y, z);
    }
    pAttr.needsUpdate = true;
    corePointLight.intensity = 22.5 + Math.sin(elapsed * 4.1) * 2 + Math.sin(elapsed * 6.9) * 0.9;
    eastLight.intensity = 9.5 + Math.sin(elapsed * 2.6) * 1.4;
    const ePulse = 0.5 + 0.5 * Math.sin(elapsed * 3.8);
    eastLaneMat.opacity = activeEast ? 0.38 + ePulse * 0.38 : 0.14;
    for (let i = 0; i < eastMarkers.length; i++) {
      eastMarkers[i].scale.setScalar(activeEast ? 1 + 0.06 * Math.sin(elapsed * 3.8 - i * 0.7) : 0.9);
    }
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * (flankMode === "dormant" ? 2.4 : 5.2));
    if (flankMode === "dormant") {
      flankChevronMat.opacity = 0.25 + pulse * 0.22;
      flankHaloMat.opacity = 0.26 + pulse * 0.16;
      flankLight.intensity = 7.5 + pulse * 3;
    } else if (flankMode === "imminent") {
      flankChevronMat.opacity = 0.42 + pulse * 0.48;
      flankHaloMat.opacity = 0.45 + pulse * 0.32;
      flankLight.intensity = 13 + pulse * 6;
    } else {
      flankChevronMat.opacity = (activeWest ? 0.45 : 0.24) + pulse * 0.35;
      flankHaloMat.opacity = 0.38 + pulse * 0.22;
      flankLight.intensity = 12 + pulse * 4;
    }
    for (let i = 0; i < flankChevrons.length; i++) {
      const s = 1 + 0.08 * Math.sin(elapsed * 4 - i * 0.8);
      flankChevrons[i].scale.setScalar(s);
    }
    for (const s of sockets) {
      if (!s.towerGroup) {
        s.runeRing.rotation.z = elapsed * 0.55;
        s.runeMat.opacity = 0.58 + Math.sin(elapsed * 3 + s.id) * 0.25;
      }
    }
  }
  function dispose() {
    scene.remove(group);
    group.traverse((obj) => {
      if (obj instanceof THREE5.Mesh || obj instanceof THREE5.Points || obj instanceof THREE5.Sprite) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m?.dispose();
        }
      }
    });
  }
  return {
    group,
    sockets,
    socketHitMeshes,
    corePointLight,
    update,
    setLowFx,
    setActiveLanes,
    setFlankWarningState,
    getPathLength,
    samplePath,
    getSocketBaseY: (socketId) => sockets[socketId]?.deckY ?? 0,
    dispose
  };
}

// src/campaignWorld.ts
import * as THREE6 from "three";
var THEMES2 = {
  jade_bamboo: { sky: 2505787, air: 4810072, light: 16768681, soil: 4019778, ridge: 3491902, road: 9146489, edge: 6388568, beam: 5519658, roof: 2243892, accent: 12048778, particle: 14016672, ground: 0.1, basin: 0.72, water: 3171412 },
  iron_forge: { sky: 2431008, air: 5976617, light: 16755045, soil: 4010810, ridge: 2697522, road: 7820870, edge: 5978412, beam: 4336421, roof: 3420218, accent: 16742453, particle: 16750672, ground: 0.25, basin: 0.95, water: 13914662 },
  cloud_temple: { sky: 8689580, air: 9608883, light: 16767673, soil: 8750480, ridge: 5527921, road: 12235169, edge: 9272169, beam: 6306624, roof: 3884392, accent: 16172930, particle: 16181214, ground: 0.55, basin: 1.4, water: null },
  salt_marsh: { sky: 2374978, air: 6521197, light: 15847832, soil: 5136721, ridge: 4479048, road: 9073491, edge: 6773057, beam: 4929321, roof: 3558470, accent: 16370810, particle: 16245668, ground: 0.14, basin: 0.64, water: 3496797 },
  sunken_ruins: { sky: 1644325, air: 4602205, light: 13023231, soil: 4671066, ridge: 3485260, road: 8682901, edge: 5786478, beam: 6578297, roof: 3683663, accent: 7986140, particle: 13209843, ground: 0.05, basin: 0.45, water: 3221587 },
  scarlet_city: { sky: 3417139, air: 6636878, light: 16765351, soil: 6443855, ridge: 4669264, road: 11307382, edge: 7821644, beam: 8010046, roof: 2636616, accent: 16756578, particle: 16761468, ground: 0.05, basin: 0.25, water: null },
  storm_citadel: { sky: 1515834, air: 4675705, light: 11852031, soil: 4609643, ridge: 3162456, road: 9607063, edge: 6715275, beam: 5720663, roof: 2372680, accent: 8045823, particle: 12967423, ground: 0.32, basin: 1.15, water: null }
};
function rng(seed) {
  return () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}
function createCampaignWorld(scene, assets, stage) {
  const id = stage.id, theme = THEMES2[id], layout = CAMPAIGN_LAYOUTS[id];
  const group = new THREE6.Group();
  group.name = "campaign-" + id;
  const rand = rng(Array.from(id).reduce((a, c) => Math.imul(a, 31) + c.charCodeAt(0), 217));
  scene.background = new THREE6.Color(theme.sky);
  scene.fog = new THREE6.FogExp2(theme.air, id === "cloud_temple" ? 0.014 : 0.01);
  scene.add(group);
  const ambient = new THREE6.HemisphereLight(theme.light, theme.ridge, id === "sunken_ruins" ? 1.72 : 2.01);
  const sun = new THREE6.DirectionalLight(theme.light, 2.1);
  sun.position.set(-14, 23, -11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 19, bottom: -19, near: 0.5, far: 66 });
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -17e-5;
  group.add(ambient, sun);
  const corePointLight = new THREE6.PointLight(theme.accent, 34, 9, 2);
  corePointLight.position.set(stage.corePos.x, stage.corePos.y + 1.8, stage.corePos.z);
  group.add(corePointLight);
  const rim = new THREE6.DirectionalLight(theme.accent, 0.74);
  rim.position.set(8, 12, 14);
  group.add(rim);
  const instancedMeshes = [];
  const privateResources = /* @__PURE__ */ new Set();
  const nextTex = (source, x, y) => {
    const t = source.clone();
    t.wrapS = t.wrapT = THREE6.RepeatWrapping;
    t.repeat.set(x, y);
    t.needsUpdate = true;
    privateResources.add(t);
    return t;
  };
  const track = (obj2) => {
    group.add(obj2);
    privateResources.add(obj2.geometry);
    if (Array.isArray(obj2.material)) obj2.material.forEach((m) => privateResources.add(m));
    else privateResources.add(obj2.material);
    return obj2;
  };
  const box = new THREE6.BoxGeometry(1, 1, 1);
  const rock = new THREE6.DodecahedronGeometry(1, 0);
  const log = new THREE6.CylinderGeometry(0.42, 0.52, 1, 7);
  const cone = new THREE6.ConeGeometry(0.65, 1, 7);
  const drop = new THREE6.CylinderGeometry(0.46, 0.63, 1, 8);
  const leaf = new THREE6.BufferGeometry();
  leaf.setAttribute("position", new THREE6.Float32BufferAttribute([
    0,
    0,
    0,
    -0.17,
    0.22,
    0.08,
    0,
    0.31,
    0.14,
    0,
    0,
    0,
    0,
    0.31,
    0.14,
    0.17,
    0.22,
    0.08,
    -0.17,
    0.22,
    0.08,
    -0.12,
    0.53,
    0.03,
    0,
    0.31,
    0.14,
    0,
    0.31,
    0.14,
    0.12,
    0.53,
    0.03,
    0.17,
    0.22,
    0.08,
    -0.12,
    0.53,
    0.03,
    0,
    0.78,
    -0.09,
    0,
    0.31,
    0.14,
    0,
    0.31,
    0.14,
    0,
    0.78,
    -0.09,
    0.12,
    0.53,
    0.03
  ], 3));
  leaf.computeVertexNormals();
  const obj = new THREE6.Object3D();
  const color2 = new THREE6.Color();
  const batch = /* @__PURE__ */ new Map();
  const calibrated = /* @__PURE__ */ new Map();
  function neutralAlbedo(source, scaleX, scaleY) {
    const previous = calibrated.get(source);
    const useful = typeof document !== "undefined" && !previous;
    let master = previous;
    if (useful) {
      const img = source.image;
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (ctx && img) {
        ctx.drawImage(img, 0, 0, 128, 128);
        const patch = ctx.getImageData(0, 0, 128, 128);
        for (let k = 0; k < patch.data.length; k += 4) {
          const lum = 0.2126 * patch.data[k] + 0.7152 * patch.data[k + 1] + 0.0722 * patch.data[k + 2];
          const channel = Math.max(135, Math.min(255, 128 + lum * 0.79));
          patch.data[k] = patch.data[k + 1] = patch.data[k + 2] = channel;
          patch.data[k + 3] = 255;
        }
        ctx.putImageData(patch, 0, 0);
        master = new THREE6.CanvasTexture(canvas);
        master.colorSpace = THREE6.SRGBColorSpace;
        calibrated.set(source, master);
        privateResources.add(master);
      }
    }
    return nextTex(master ?? source, scaleX, scaleY);
  }
  function coatWith(b, rx, ry, power, roughness, metalness = 0) {
    return new THREE6.MeshStandardMaterial({
      map: neutralAlbedo(b.map, rx, ry),
      normalMap: nextTex(b.normalMap, rx, ry),
      roughnessMap: nextTex(b.roughnessMap, rx, ry),
      normalScale: new THREE6.Vector2(power, power),
      roughness,
      metalness
    });
  }
  const rockSet = id === "storm_citadel" ? assets.cliffTex : assets.passGraniteTex;
  const matWall = coatWith(rockSet, 1.45, 1.2, 0.54, 0.89, 0.03);
  const matWood = coatWith(assets.darkTimberTex, 1.02, 1.53, 0.65, 0.73, 0.025);
  const matRoof = coatWith(assets.charcoalTileTex, 2.35, 2.12, 0.93, 0.64, 0.08);
  const matRoad = coatWith(bridgeTextures(), 1.06, 1.18, 0.8, 0.72, 0.04);
  function bridgeTextures() {
    return id === "salt_marsh" || id === "cloud_temple" ? assets.darkTimberTex : assets.roadTex;
  }
  const matMetal = coatWith(assets.cinnabarLacquerTex, 1.08, 1.08, 0.34, 0.44, 0.28);
  const matGem = new THREE6.MeshStandardMaterial({ roughness: 0.31, emissive: theme.accent, emissiveIntensity: id === "iron_forge" ? 0.86 : 0.44 });
  const matLeaf = new THREE6.MeshStandardMaterial({ roughness: 0.86, side: THREE6.DoubleSide });
  function use(shape, p, s, c, r = [0, 0, 0], surface = "wall") {
    const key2 = shape + surface;
    let b = batch.get(key2);
    if (!b) {
      const geo = { box, rock, log, cone, drop, leaf }[shape], mat = surface === "gem" ? matGem : surface === "leaf" ? matLeaf : surface === "wood" ? matWood : surface === "metal" ? matMetal : surface === "roof" ? matRoof : surface === "road" ? matRoad : matWall;
      b = { geo, mat, items: [] };
      batch.set(key2, b);
    }
    b.items.push({ p, s, r, c });
  }
  const B = (x, y, z, w, h, d, c, yaw = 0, surface = "wall") => use("box", [x, y, z], [w, h, d], c, [0, yaw, 0], surface);
  const C = (x, y, z, w, h, d, c, yaw = 0, surface = "wall") => use("log", [x, y, z], [w, h, d], c, [0, yaw, 0], surface);
  const R = (x, y, z, w, h, d, c = theme.ridge) => use("rock", [x, y, z], [w, h, d], c, [rand() * 0.7, rand() * Math.PI, rand() * 0.55]);
  const unit = (v) => Math.max(0, Math.min(1, v));
  const curves = layout.lanes.map((path) => new THREE6.CatmullRomCurve3(path.map((p) => new THREE6.Vector3(p.x, p.y, p.z)), false, "centripetal"));
  const lengths = curves.map((c) => c.getLength());
  const sampleSets = curves.map((c) => c.getSpacedPoints(100));
  const samples = sampleSets.flat();
  const all = [...samples, ...stage.sockets.map((s) => new THREE6.Vector3(s.x, s.y, s.z))];
  const boardX = Math.max(14, ...all.map((p) => Math.abs(p.x) + 2.4));
  const boardZ = Math.max(10.5, ...all.map((p) => Math.abs(p.z) + 2.4));
  function distanceToPath(x, z) {
    let best = Infinity;
    for (const p of samples) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2);
    return Math.sqrt(best);
  }
  function floorY(x, z) {
    let near = Infinity, y = theme.ground;
    for (const p of samples) {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < near) {
        near = d;
        y = p.y;
      }
    }
    const q = Math.sqrt(near);
    const sx = Math.max(Math.abs(x) / boardX, Math.abs(z) / boardZ);
    const undulate = 0.23 * Math.sin(x * 0.72 + z * 0.58) * Math.cos(z * 0.37) + 0.12 * Math.cos(x * 0.19 - z * 0.51);
    let border = theme.ground - theme.basin * 0.44 + undulate;
    if (id === "cloud_temple") border -= 0.74;
    if (id === "salt_marsh") border -= 0.13 + Math.max(0, 0.34 * Math.sin(x * 0.39) * Math.sin(z * 0.39));
    if (id === "jade_bamboo") border = 0.12 + undulate - 0.32 * Math.exp(-((z - 7.7 * Math.sin(x * 0.13) - 1.3) ** 2) / 5.8);
    if (id === "iron_forge") {
      const lavaChannel = z - Math.sin(x * 0.267) * 3.7;
      border = 0.43 + undulate * 0.77 - 0.58 * Math.exp(-(lavaChannel ** 2) / 6.9) - 0.47 * Math.exp(-((z + 7.3) ** 2) / 3.3);
    }
    if (id === "sunken_ruins") border = 0.45 + undulate * 0.12 - 0.44 * Math.exp(-((x - 2) ** 2 + (z - 6) ** 2) / 21) - 0.56 * Math.exp(-((x + 1) ** 2 + (z + 7) ** 2) / 14);
    if (id === "scarlet_city") border = 0.33 + undulate * 0.14;
    const road = y - 0.13 - (id === "salt_marsh" ? 0.17 : 0);
    const k = unit((q - 1.05) / 2);
    let base = THREE6.MathUtils.lerp(road, border, k * k * (3 - 2 * k)) - 0.27 * Math.max(0, (sx - 0.86) / 0.14);
    for (const s of stage.sockets) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < 1.63) base = THREE6.MathUtils.lerp(base, s.y - 0.16, unit((1.63 - d) / 0.95));
    }
    return base;
  }
  const groundGeo = new THREE6.PlaneGeometry(boardX * 2, boardZ * 2, 58, 46);
  groundGeo.rotateX(-Math.PI / 2);
  const attr = groundGeo.attributes.position;
  const colours = new Float32Array(attr.count * 3);
  const groundC = new THREE6.Color(theme.soil), edgeC = new THREE6.Color(theme.ridge), snowC = new THREE6.Color(10267586);
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i), z = attr.getZ(i), h = floorY(x, z);
    attr.setY(i, h);
    const fleck = unit(0.19 + 0.38 * Math.sin(x * 0.39 + z * 0.18) * Math.sin(z * 0.71) + rand() * 0.36);
    color2.copy(groundC).lerp(edgeC, fleck * 0.75).multiplyScalar(0.88 + rand() * 0.2);
    if (id === "storm_citadel" && fleck > 0.43) color2.lerp(snowC, fleck * 0.67);
    colours.set([color2.r, color2.g, color2.b], i * 3);
  }
  groundGeo.setAttribute("color", new THREE6.BufferAttribute(colours, 3));
  if (id === "cloud_temple" && groundGeo.index) {
    const islands = [
      [-12, 6.8, 2.8],
      [-11, -7, 2.45],
      [-5.5, -6.1, 2.02],
      [-7.7, 2.4, 2.45],
      [1, -1.1, 3.3],
      [7.4, 0.3, 2.8],
      [11.1, 1.2, 3.29],
      [-0.7, 8.1, 2.03],
      [4.2, -7.4, 2.32]
    ];
    const faces = [];
    for (let i = 0; i < groundGeo.index.count; i += 3) {
      const a = groundGeo.index.getX(i), b = groundGeo.index.getX(i + 1), c = groundGeo.index.getX(i + 2);
      const px = (attr.getX(a) + attr.getX(b) + attr.getX(c)) / 3, pz = (attr.getZ(a) + attr.getZ(b) + attr.getZ(c)) / 3;
      const wiggle = 0.19 * Math.cos(px * 2.2 + pz * 0.92) + 0.22 * Math.sin(pz * 2.8);
      if (islands.some(([x, z, r]) => Math.hypot(px - x, (pz - z) * 0.93) < r + wiggle) || stage.sockets.some((target) => Math.hypot(px - target.x, pz - target.z) < 0.91)) {
        faces.push(a, b, c);
      }
    }
    groundGeo.setIndex(faces);
    for (const [x, z, r] of islands) {
      const y = floorY(x, z);
      use("rock", [x, y - 0.88, z], [r * 0.93, 1.65, r * 0.9], theme.ridge, [0.14, rand() * 6, 0.19]);
      use("cone", [x, y - 2.42, z], [r * 1.14, 2.41, r * 0.87], theme.ridge, [Math.PI, rand(), 0.1]);
    }
  }
  groundGeo.computeVertexNormals();
  const terrainMat = coatWith(
    id === "storm_citadel" ? assets.snowTex : id === "scarlet_city" ? assets.passGraniteTex : assets.cliffTex,
    id === "scarlet_city" ? 6.3 : 7.3,
    id === "scarlet_city" ? 4.7 : 5.4,
    0.68,
    0.91
  );
  terrainMat.vertexColors = true;
  const terrain = track(new THREE6.Mesh(groundGeo, terrainMat));
  terrain.receiveShadow = true;
  if (id !== "cloud_temple") {
    const cliff = track(new THREE6.Mesh(new THREE6.BoxGeometry(boardX * 2, 1.45, boardZ * 2), new THREE6.MeshStandardMaterial({ color: theme.ridge, roughness: 0.96, map: assets.cliffTex.map })));
    const min = Math.min(...Array.from({ length: 60 }, (_, i) => floorY((i % 2 ? 1 : -1) * boardX, (i / 30 - 1) * boardZ)));
    cliff.position.y = min - 0.71;
  }
  let liquid;
  let liquidMat;
  let fluidNormal;
  if (theme.water !== null) {
    fluidNormal = assets.waterNormalTex.clone();
    fluidNormal.wrapS = fluidNormal.wrapT = THREE6.RepeatWrapping;
    fluidNormal.repeat.set(3.8, 2.8);
    fluidNormal.needsUpdate = true;
    liquidMat = new THREE6.MeshStandardMaterial({
      color: theme.water,
      normalMap: fluidNormal,
      normalScale: new THREE6.Vector2(0.32, 0.32),
      roughness: id === "iron_forge" ? 0.57 : 0.32,
      metalness: id === "iron_forge" ? 0 : 0.23,
      emissive: id === "iron_forge" ? 16726032 : theme.water,
      emissiveIntensity: id === "iron_forge" ? 0.44 : 0.07
    });
    liquid = track(new THREE6.Mesh(new THREE6.PlaneGeometry(boardX * 1.97, boardZ * 1.97, 1, 1), liquidMat));
    liquid.rotation.x = -Math.PI / 2;
    liquid.position.y = Math.min(...samples.map((p) => p.y)) - (id === "salt_marsh" ? 0.35 : id === "jade_bamboo" ? 0.41 : id === "iron_forge" ? 0.44 : 0.3);
    liquid.receiveShadow = true;
  }
  const bridgeDeck = id === "salt_marsh" || id === "cloud_temple";
  const laneDecals = [];
  for (let lane = 0; lane < curves.length; lane++) {
    const flags = new THREE6.MeshBasicMaterial({ color: lane ? 16299109 : theme.accent, transparent: true, opacity: 0.42, depthWrite: false, side: THREE6.DoubleSide });
    privateResources.add(flags);
    laneDecals.push(flags);
    const c = curves[lane], count2 = Math.ceil(lengths[lane] / 0.56);
    const arrowGeo = new THREE6.BufferGeometry();
    const arrowVerts = [];
    for (let i = 0; i <= count2; i++) {
      const u = i / count2, p = c.getPointAt(u), t = c.getTangentAt(u);
      const yaw = Math.atan2(t.x, t.z), coverage = 1.67;
      if (lane === 0 || !sampleSets[0].some((q) => q.distanceToSquared(p) < 0.27 * 0.27)) {
        const jitter = 0.93 + rand() * 0.14, stoneColor = new THREE6.Color(theme.road).multiplyScalar(jitter).getHex();
        B(p.x, p.y - 0.105, p.z, coverage, 0.19, 0.68, stoneColor, yaw, "road");
        for (const side of [-1, 1]) {
          const dx = side * Math.cos(yaw) * 0.87, dz = -side * Math.sin(yaw) * 0.87;
          if (i % 3 === 0) B(p.x + dx, p.y + 0.015, p.z + dz, 0.1, 0.11, 0.72, theme.edge, yaw, bridgeDeck ? "wood" : "wall");
          if (bridgeDeck && i % 6 === 0) {
            C(p.x + dx, p.y - 0.43, p.z + dz, 0.19, 1.05, 0.19, theme.beam, yaw, "wood");
            B(p.x + dx, p.y + 0.24, p.z + dz, 0.09, 0.49, 0.1, theme.beam, yaw, "wood");
            B(p.x + dx, p.y + 0.43, p.z + dz, 0.11, 0.09, 3.19, theme.edge, yaw, "wood");
          }
          if (i % 10 === 2 && side === (lane ? 1 : -1) && u > 0.13 && u < 0.88) lantern(p.x + dx * 1.37, p.y, p.z + dz * 1.37, false);
        }
      }
      if (i % 7 === 3 && u < 0.86 && (lane === 0 || !sampleSets[0].some((q) => q.distanceToSquared(p) < 0.44 * 0.44))) {
        const h = p.y + 0.019, tx = t.x, tz = t.z, nx = tz, nz = -tx;
        const v = (a, b) => [p.x + tx * a + nx * b, h, p.z + tz * a + nz * b];
        for (const side of [-1, 1]) arrowVerts.push(...v(0.18, 0), ...v(-0.16, 0.24 * side), ...v(-0.07, 0.24 * side), ...v(0.18, 0), ...v(-0.07, 0.24 * side), ...v(0.28, 0));
      }
    }
    arrowGeo.setAttribute("position", new THREE6.Float32BufferAttribute(arrowVerts, 3));
    track(new THREE6.Mesh(arrowGeo, flags));
  }
  function lantern(x, y, z, tall) {
    const h = tall ? 1.55 : 0.82;
    C(x, y + h * 0.5, z, 0.11, h, 0.11, theme.beam, 0, "wood");
    use("drop", [x, y + h, z], [0.32, 0.29, 0.31], theme.accent, [0, 0, 0], "gem");
    B(x, y + h + 0.18, z, 0.38, 0.075, 0.36, theme.roof, 0, "metal");
    B(x, y + 0.06, z, 0.26, 0.12, 0.27, theme.ridge);
  }
  function eaves(x, y, z, w, d, yaw, c = theme.roof) {
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const pos2 = (u, v) => [x + u * cos + v * sin, z - u * sin + v * cos];
    const roofHeight = 0.44 + d * 0.16;
    for (let j = 0; j < 7; j++) {
      const u = -w / 2 + w * j / 6;
      for (const side of [-1, 1]) {
        const [px, pz] = pos2(u, side * d * 0.27);
        const localH = y + roofHeight * 0.53 + 0.16 * Math.pow(Math.abs(u) / (w * 0.52), 2);
        use("box", [px, localH, pz], [w / 6 + 0.04, 0.154, d * 0.6], j % 2 ? c : new THREE6.Color(c).multiplyScalar(0.86).getHex(), [side * -0.39, yaw, 0], "roof");
      }
    }
    B(x, y + roofHeight, z, w * 1.09, 0.12, 0.16, theme.edge, yaw, "metal");
    for (const side of [-1, 1]) {
      const [px, pz] = pos2(side * w * 0.53, 0);
      use("cone", [px, y + roofHeight + 0.13, pz], [0.23, 0.42, 0.21], theme.accent, [0, yaw, 0], "metal");
    }
  }
  function gate(x, y, z, yaw, span, major) {
    const ca = Math.cos(yaw), sn = Math.sin(yaw);
    const height = major ? 2.65 : 1.86;
    for (const side of [-1, 1]) {
      const dx = side * span * 0.43;
      const gx = x + dx * ca, gz = z - dx * sn;
      B(gx, y + 0.13, gz, 0.61, 0.26, 0.66, theme.edge, yaw);
      C(gx, y + height * 0.51, gz, 0.37, height, 0.37, theme.beam, yaw, "wood");
      B(gx, y + height * 0.8, gz, 0.48, 0.2, 0.46, theme.edge, yaw, "wood");
      if (major) lantern(gx + side * ca * 0.59, y, gz - side * sn * 0.59, true);
    }
    B(x, y + height * 0.88, z, span * 1.04, 0.18, 0.42, theme.beam, yaw, "wood");
    B(x, y + height * 0.78, z, span * 0.46, 0.36, 0.24, theme.edge, yaw, "metal");
    B(x, y + height * 0.78, z, span * 0.33, 0.22, 0.27, theme.accent, yaw, "gem");
    eaves(x, y + height, z, span * 1.37, major ? 1.76 : 1.09, yaw);
    if (major) {
      const [p, q] = [x + 0.11 * sn, z + 0.11 * ca];
      eaves(p, y + height + 0.49, q, span * 0.98, 1.26, yaw);
      for (const d of [-0.73, -0.36, 0.36, 0.73]) {
        const bx = x + d * span * 0.47 * ca, bz = z - d * span * 0.47 * sn;
        B(bx, y + height * 0.95, bz, 0.16, 0.21, 0.82, theme.beam, yaw, "wood");
      }
    }
  }
  for (let i = 0; i < curves.length; i++) {
    const p = curves[i].getPointAt(0), t = curves[i].getTangentAt(0);
    gate(p.x, p.y - 0.03, p.z, Math.atan2(t.x, t.z), 1.91, false);
  }
  const end = curves[0].getTangentAt(1);
  const goalYaw = Math.atan2(end.x, end.z), goal = stage.corePos;
  gate(goal.x, goal.y - 0.028, goal.z, goalYaw, 3.38, true);
  const focalModel = { jade_bamboo: "lake_core_gate", cloud_temple: "lake_pavilion", scarlet_city: "pass_cinnabar_gate", storm_citadel: "lantern_gate" };
  if (focalModel[id]) {
    const focal = instantiateModel(assets, focalModel[id], id === "cloud_temple" ? 1.1 : 1.21);
    focal.position.set(goal.x + end.x * 1.93, goal.y - 0.04, goal.z + end.z * 1.93);
    focal.rotation.y = goalYaw;
    group.add(focal);
  }
  if (id === "sunken_ruins" || id === "iron_forge" || id === "salt_marsh") {
    for (const side of [-1, 1]) {
      const x = goal.x + Math.sin(goalYaw) * 0.44 + side * Math.cos(goalYaw) * 2.65;
      const z = goal.z + Math.cos(goalYaw) * 0.44 - side * Math.sin(goalYaw) * 2.65;
      const y = goal.y;
      if (id === "salt_marsh") {
        for (let i = 0; i < 7; i++) {
          const k = (i - 3) * 0.14;
          B(x + Math.cos(goalYaw) * k, y + 0.67, z - Math.sin(goalYaw) * k, 0.12, 1.39, 0.26, theme.beam, goalYaw, "wood");
        }
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI * 0.25;
          use(
            "box",
            [x + Math.cos(goalYaw) * Math.cos(a) * 0.51, y + 0.8 + Math.sin(a) * 0.51, z - Math.sin(goalYaw) * Math.cos(a) * 0.51],
            [0.43, 0.1, 0.1],
            theme.edge,
            [0, goalYaw, a],
            "wood"
          );
        }
      } else if (id === "sunken_ruins") {
        C(x, y + 0.81, z, 0.69, 1.78, 0.67, theme.beam, goalYaw);
        B(x, y + 0.16, z, 1.1, 0.31, 0.94, theme.edge, goalYaw);
        B(x, y + 1.72, z, 0.86, 0.17, 0.83, theme.edge, goalYaw);
        use("rock", [x, y + 2.01, z], [0.22, 0.49, 0.22], theme.accent, [0.1, goalYaw, 0.12], "gem");
      } else {
        C(x, y + 0.65, z, 0.65, 1.42, 0.67, theme.ridge, goalYaw, "metal");
        C(x, y + 1.36, z, 0.85, 0.32, 0.86, 11566931, goalYaw, "metal");
        use("drop", [x, y + 1.53, z], [0.38, 0.27, 0.38], theme.accent, [0, goalYaw, 0], "gem");
      }
    }
  }
  function safe(x, z, padding = 1.65) {
    return distanceToPath(x, z) > padding && stage.sockets.every((s) => Math.hypot(x - s.x, z - s.z) > 1.53);
  }
  const minFloor = Math.min(...samples.map((p) => p.y));
  const prop = (cx, cz, key2, density) => {
    if (!safe(cx, cz)) return;
    const gy = floorY(cx, cz);
    switch (key2) {
      case "jade_bamboo": {
        for (let n = 0; n < 5; n++) {
          const dx = (rand() - 0.5) * 1.07, dz = (rand() - 0.5) * 0.89, x = cx + dx, z = cz + dz, y = floorY(x, z), h = 1.55 + rand() * 1.8;
          use("log", [x, y + h * 0.48, z], [0.12, h, 0.12], n % 2 ? 7310425 : 4089678, [(rand() - 0.5) * 0.2, 0, (rand() - 0.5) * 0.25], "wood");
          for (let k = 1; k < 5; k++) C(x, y + k * h / 5, z, 0.142, 0.046, 0.142, 9085547);
          for (let k = 0; k < 5; k++) {
            const ry = (k + 1) * 1.84 + n;
            const limb = 0.2 + 0.04 * k, bx = x + limb * Math.sin(ry), bz = z + limb * Math.cos(ry), by = y + h * (0.55 + k * 0.085);
            for (let j = 0; j < 4; j++) {
              const a = ry + (j - 1.5) * 0.57;
              use(
                "leaf",
                [bx + 0.11 * Math.sin(a), by + j % 2 * 0.08, bz + 0.11 * Math.cos(a)],
                [0.56 + rand() * 0.19, 0.58 + rand() * 0.42, 0.74],
                (j + n) % 3 === 0 ? 9546090 : (j + n) % 2 ? 7311952 : 4880716,
                [0.91, a, (j - 1.5) * 0.29],
                "leaf"
              );
            }
          }
        }
        R(cx, gy - 0.09, cz, 0.55, 0.38, 0.51, 6781283);
        break;
      }
      case "iron_forge": {
        if (density % 4 === 0) {
          const rot2 = 0.25 * Math.sin(cx);
          for (const d of [-0.49, 0.49]) {
            B(cx + d, gy + 0.53, cz, 0.16, 1.12, 0.19, theme.beam, rot2, "wood");
            B(cx + d, gy + 0.04, cz, 0.43, 0.12, 0.51, theme.edge, rot2);
          }
          B(cx, gy + 1.11, cz, 1.31, 0.21, 0.36, theme.beam, rot2, "wood");
          B(cx, gy + 0.26, cz, 0.73, 0.28, 0.56, 4930619, rot2, "metal");
          B(cx, gy + 0.43, cz, 0.61, 0.073, 0.49, theme.accent, rot2, "gem");
          if (density % 8 === 0) eaves(cx, gy + 1.31, cz, 1.62, 1.09, rot2);
        } else {
          for (let n = 0; n < 3; n++) R(cx + (rand() - 0.5) * 0.85, gy + 0.26 + rand() * 0.19, cz + (rand() - 0.5) * 0.86, 0.28 + rand() * 0.37, 0.55 + rand() * 0.5, 0.37, 4603978);
          use("cone", [cx, gy + 0.21, cz], [0.11, 0.42, 0.24], theme.accent, [0.19, rand(), 0.23], "gem");
        }
        break;
      }
      case "cloud_temple": {
        R(cx, gy - 0.32, cz, 0.85, 0.7, 0.66);
        use("cone", [cx, gy - 0.84, cz], [1.06, 1.45, 0.76], theme.ridge, [Math.PI, rand() * 6, 0]);
        if (density % 3 === 0) {
          B(cx, gy + 0.17, cz, 0.64, 0.22, 0.61, theme.edge);
          C(cx, gy + 0.55, cz, 0.34, 0.75, 0.37, 8026251);
          eaves(cx, gy + 0.94, cz, 0.99, 0.8, 0.3);
        } else {
          C(cx, gy + 0.31, cz, 0.13, 0.68, 0.13, theme.beam, 0, "wood");
          use("rock", [cx, gy + 0.78, cz], [0.71, 0.22, 0.54], 6716784, [0.08, rand(), 0.09]);
          use("rock", [cx + 0.16, gy + 1.02, cz + 0.13], [0.47, 0.24, 0.4], 7438194, [0, rand(), 0]);
        }
        break;
      }
      case "salt_marsh": {
        if (density % 6 === 0) {
          for (const d of [-0.23, 0.24]) C(cx + d, gy + 0.52, cz, 0.2, 1.12, 0.2, theme.beam, 0, "wood");
          B(cx, gy + 0.57, cz, 0.83, 0.17, 0.21, 9338198, 0, "wood");
          B(cx, gy + 0.77, cz, 0.75, 0.17, 0.21, 10192473, 0, "wood");
          lantern(cx + 0.55, gy, cz, false);
        } else for (let j = 0; j < 6; j++) {
          const x = cx + (rand() - 0.5) * 0.75, z = cz + (rand() - 0.5) * 0.75, h = 0.43 + rand() * 0.55, y = Math.max(floorY(x, z), minFloor - 0.43);
          use("log", [x, y + h * 0.42, z], [0.026, h, 0.029], j % 2 ? 8950877 : 7434052, [0.14, 0, 0.13], "wood");
          use("drop", [x - 0.07, y + h * 0.88, z + 0.06], [0.082, 0.19, 0.065], 11176534, [0.13, 0, 0.13]);
        }
        break;
      }
      case "sunken_ruins": {
        if (density % 3 !== 0) {
          const h = 0.67 + rand() * 1.56;
          B(cx, gy + 0.1, cz, 0.73, 0.21, 0.75, theme.edge);
          C(cx, gy + h * 0.52 + 0.1, cz, 0.43, h, 0.46, 7103356);
          B(cx, gy + h + 0.13, cz, 0.62, 0.17, 0.64, theme.beam);
          if (density % 2 === 0) use("rock", [cx, gy + h + 0.39, cz], [0.14, 0.36, 0.15], theme.accent, [0.12, rand(), 0.15], "gem");
        } else {
          for (let j = 0; j < 4; j++) R(cx + (rand() - 0.5) * 1.11, gy + 0.1, cz + (rand() - 0.5) * 0.96, 0.13 + rand() * 0.25, 0.17 + rand() * 0.24, 0.28);
          for (let j = 0; j < 3; j++) use("rock", [cx + (0.32 * j - 0.31), gy + 0.37, cz + 0.13 * j], [0.13, 0.46, 0.15], j % 2 ? 9204386 : theme.accent, [0.17, j, 0.29], "gem");
        }
        break;
      }
      case "scarlet_city": {
        if (density % 3 === 0) gate(cx, gy, cz, Math.PI * 0.5, 1.44, false);
        else {
          for (let k = 0; k < 4; k++) {
            B(cx - 0.57 + k * 0.38, gy + 0.29, cz, 0.39, 0.56, 0.36, k % 2 ? 7887196 : 6902618);
            B(cx - 0.57 + k * 0.38, gy + 0.62, cz, 0.42, 0.105, 0.41, theme.edge, 0, "metal");
          }
          C(cx, gy + 0.75, cz + 0.37, 0.34, 0.38, 0.34, 8801607, 0, "wood");
          lantern(cx + 0.81, gy, cz, true);
        }
        break;
      }
      case "storm_citadel": {
        const slate = 5267579, frost = 9346742;
        const h = 0.4 + rand() * 1.32;
        R(cx, gy + 0.32 * h, cz, 0.54, h, 0.62, slate);
        R(cx + 0.1, gy + 0.84 * h, cz - 0.05, 0.39, h * 0.47, 0.39, frost);
        if (density % 4 === 0) {
          B(cx, gy + 0.14, cz, 1.11, 0.27, 0.77, theme.edge);
          B(cx, gy + 0.59, cz, 0.52, 0.89, 0.49, theme.ridge, 0, "metal");
          use("drop", [cx, gy + 1.21, cz], [0.31, 0.63, 0.32], theme.accent, [0.2, rand(), 0.22], "gem");
        } else if (density % 3 === 0) {
          C(cx, gy + 0.69, cz, 0.16, 1.42, 0.16, theme.beam, 0, "wood");
          for (let k = 0; k < 3; k++) use("cone", [cx, gy + 0.71 + k * 0.33, cz], [0.78 - k * 0.14, 0.65, 0.71 - k * 0.12], k === 2 ? frost : 4216168, [0, k, 0]);
        }
        break;
      }
    }
  };
  function scenicHall(x, z, w, d, roofY, levels) {
    if (!safe(x, z, 2.5)) return;
    const y = floorY(x, z);
    B(x, y + 0.1, z, w * 1.17, 0.25, d * 1.25, theme.edge);
    B(x, y + 0.39, z, w * 0.92, 0.35, d * 0.98, theme.ridge);
    B(x, y + 0.7 + roofY * 0.32, z, w * 0.84, roofY * 0.68, d * 0.8, theme.beam, 0, "wood");
    for (let i = 0; i < 5; i++) {
      const xx = x + (-0.38 + 0.19 * i) * w;
      C(xx, y + 0.67 + roofY * 0.32, z + d * 0.46, 0.2, roofY * 0.85, 0.2, theme.beam, 0, "wood");
      if (i % 2 === 1) B(xx, y + 0.98 + roofY * 0.25, z + d * 0.435, 0.2, 0.45, 0.055, theme.accent, 0, "gem");
    }
    eaves(x, y + 0.66 + roofY, z, w * 1.22, d * 1.12, 0);
    if (levels > 1) {
      B(x, y + roofY + 1.16, z, w * 0.6, 0.72, d * 0.65, theme.beam, 0, "wood");
      eaves(x, y + roofY + 1.54, z, w * 0.83, d * 0.83, 0);
    }
    lantern(x - w * 0.61, y, z + d * 0.59, true);
    lantern(x + w * 0.61, y, z + d * 0.59, true);
  }
  if (id === "scarlet_city") {
    scenicHall(-8.9, -10, 3.55, 1.65, 1.1, 2);
    scenicHall(-1.8, -8.7, 3.81, 2.36, 1.59, 2);
    scenicHall(6.4, -8.3, 4.45, 2.42, 1.31, 2);
    for (const x of [-12, -8, -4, 0, 4, 8, 12]) {
      const z = -10.2, y = floorY(x, z);
      B(x, y + 0.64, z, 3.92, 1.28, 0.41, 7885651);
      B(x, y + 1.34, z, 3.98, 0.18, 0.67, theme.roof, 0, "metal");
      for (const dx of [-1.3, 0, 1.3]) B(x + dx, y + 0.84, z + 0.25, 0.075, 0.67, 0.13, 11044204);
    }
  } else if (id === "iron_forge") {
    scenicHall(-0.1, -9.6, 3.16, 1.78, 1.05, 1);
    scenicHall(6.7, 5.5, 3.16, 1.55, 1.05, 1);
    for (const [x, z] of [[-8.7, -4.3], [-0.4, 6], [5.6, -8.8]]) {
      if (!safe(x, z, 2.1)) continue;
      const y = floorY(x, z);
      C(x, y + 0.47, z, 0.73, 1.06, 0.74, 5458253);
      C(x, y + 1.03, z, 0.91, 0.19, 0.93, 10181190, 0, "metal");
      C(x, y + 1.14, z, 0.57, 0.09, 0.59, theme.accent, 0, "gem");
      C(x + 0.36, y + 1.52, z - 0.24, 0.23, 1.15, 0.26, 4735307, 0, "metal");
      C(x + 0.36, y + 2.07, z - 0.24, 0.29, 0.12, 0.29, 7950406, 0, "metal");
    }
  } else if (id === "sunken_ruins") {
    for (const x of [-8, -4, 0, 4, 8, 12]) {
      const z = -9.8, y = floorY(x, z);
      if (!safe(x, z)) continue;
      B(x, y + 0.32, z, 3.16, 0.61, 0.71, theme.ridge);
      B(x, y + 0.78, z, 0.72, 1.32, 0.95, theme.beam);
      B(x, y + 1.46, z, 0.87, 0.16, 1.09, theme.edge);
      B(x, y + 0.92, z + 0.49, 0.32, 0.48, 0.11, theme.accent, 0, "gem");
    }
  } else if (id === "storm_citadel") {
    scenicHall(1.8, -8.8, 3.12, 1.71, 1.34, 2);
    scenicHall(8.9, 5.9, 2.71, 1.46, 1.16, 1);
    for (const [x, z] of [[-3.1, -8], [-0.4, 6.4], [4.7, -6.8]]) {
      if (!safe(x, z, 2)) continue;
      const y = floorY(x, z);
      R(x, y + 0.38, z, 0.59, 0.72, 0.54, theme.ridge);
      for (const n of [0, 1, 2]) use("rock", [x + (0.3 * n - 0.29), y + 0.86, z + (n % 2 ? 0.16 : -0.09)], [0.17, 0.77 - n * 0.12, 0.19], theme.accent, [0.12, n * 0.56, 0.24], "gem");
    }
  } else if (id === "salt_marsh") {
    scenicHall(-2.8, -7.4, 2.85, 1.62, 1.3, 1);
    scenicHall(7.4, 5.7, 2.53, 1.62, 1.07, 1);
  } else if (id === "jade_bamboo") {
    scenicHall(3.1, -7.1, 2.72, 1.39, 1.16, 1);
  }
  const count = id === "scarlet_city" ? 23 : id === "cloud_temple" ? 29 : 51;
  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * boardX * 1.85, z = (rand() - 0.5) * boardZ * 1.81;
    prop(x, z, id, i);
  }
  for (let n = 0; n < 30; n++) {
    const a = n / 30 * Math.PI * 2;
    if (Math.sin(a) > 0.62 && id !== "cloud_temple") continue;
    const x = Math.cos(a) * (boardX + 0.6 + rand() * 2.2), z = Math.sin(a) * (boardZ + 0.8 + rand() * 1.5);
    const h = 0.75 + rand() * 1.6;
    if (id === "scarlet_city" && n % 2 === 0) {
      B(x, h * 0.59, z, 1.6, h, 1.15, 6968155);
      eaves(x, h * 1.1, z, 1.88, 1.41, -a + 0.2);
    } else if (id === "cloud_temple") {
      const y = minFloor - 1.1 - rand() * 1.2;
      R(x, y - 0.45, z, 1.43 + rand() * 0.91, 1.4, 1.29, theme.ridge);
      use("cone", [x, y - 2.4, z], [2.1, 3.8, 2], theme.ridge, [Math.PI, rand(), 0.1]);
      for (let k = 0; k < 3; k++) use("rock", [x + rand() * 1.8 - 0.9, y - 2.75 - k * 0.36, z + rand() * 1.7 - 0.75], [0.86 + rand() * 1.3, 0.27, 0.77 + rand() * 1.1], 10002610, [0, rand(), 0]);
    } else if (id === "salt_marsh") {
      if (n % 3 !== 0) R(x, minFloor - 0.4, z, 1.28, 0.28, 0.98, 4416855);
    } else if (id === "sunken_ruins") {
      const hill = h * 1.31;
      C(x, theme.ground + hill * 0.45, z, 1.7, hill, 1.53, theme.ridge);
      R(x, theme.ground + hill, z, 1.12, 0.41, 1.01, theme.edge);
    } else {
      R(x, theme.ground + h * 0.15 - 0.36, z, 1.05 + rand() * 0.65, h, 0.9 + rand() * 0.61);
      if (id === "storm_citadel") R(x + 0.2, theme.ground + h * 0.75, z, 0.89, 0.39, 0.6, 8491945);
    }
  }
  const sockets = [];
  for (const s of stage.sockets) {
    const root = new THREE6.Group();
    root.position.set(s.x, s.y, s.z);
    group.add(root);
    C(s.x, s.y - 0.23, s.z, 1.52, 0.47, 1.52, theme.edge, 0, "metal");
    C(s.x, s.y - 0.04, s.z, 1.24, 0.22, 1.24, theme.ridge, 0, "wall");
    const runeMat = new THREE6.MeshBasicMaterial({ color: 7725805, transparent: true, opacity: 0.78, side: THREE6.DoubleSide });
    const runeRing = new THREE6.Mesh(new THREE6.RingGeometry(0.52, 0.67, 10), runeMat);
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.082;
    root.add(runeRing);
    const hitMesh = new THREE6.Mesh(new THREE6.CylinderGeometry(0.9, 0.9, 1.07, 9), new THREE6.MeshBasicMaterial({ visible: false }));
    hitMesh.position.y = 0.49;
    hitMesh.userData.socketId = s.id;
    root.add(hitMesh);
    for (const owned of [runeRing, hitMesh]) {
      privateResources.add(owned.geometry);
      privateResources.add(owned.material);
    }
    sockets.push({ id: s.id, root, hitMesh, runeRing, runeMat, towerGroup: null, deckY: s.y, towerMountY: 0.079, rangePreviewY: s.y + 0.088 });
  }
  for (const { geo, mat, items } of batch.values()) {
    const mesh = track(new THREE6.InstancedMesh(geo, mat, items.length));
    instancedMeshes.push(mesh);
    for (let k = 0; k < items.length; k++) {
      const { s, p, r, c } = items[k];
      obj.position.set(...p);
      obj.scale.set(...s);
      obj.rotation.set(...r);
      obj.updateMatrix();
      mesh.setMatrixAt(k, obj.matrix);
      mesh.setColorAt(k, color2.setHex(c));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  const clouds = [];
  if (id === "cloud_temple") {
    const hazeMat = new THREE6.SpriteMaterial({ map: assets.mistPuffTex, color: 13357548, opacity: 0.36, depthWrite: false, transparent: true, fog: false });
    privateResources.add(hazeMat);
    for (let i = 0; i < 16; i++) {
      const sprite = new THREE6.Sprite(hazeMat);
      sprite.scale.set(6.2 + rand() * 7.3, 1.3 + rand() * 1.07, 1);
      sprite.position.set((rand() - 0.5) * 31, minFloor - 2.8 + rand() * 0.69, (rand() - 0.5) * 25);
      sprite.userData.anchor = sprite.position.x;
      group.add(sprite);
      clouds.push(sprite);
    }
  }
  const particleCount = id === "scarlet_city" ? 89 : 129;
  const pointPos = new Float32Array(particleCount * 3), basePos = new Float32Array(pointPos.length);
  for (let i = 0; i < particleCount; i++) {
    basePos[i * 3] = (rand() - 0.5) * boardX * 2.3;
    basePos[i * 3 + 1] = rand() * 6;
    basePos[i * 3 + 2] = (rand() - 0.5) * boardZ * 2.2;
  }
  pointPos.set(basePos);
  const particleGeo = new THREE6.BufferGeometry();
  particleGeo.setAttribute("position", new THREE6.BufferAttribute(pointPos, 3));
  const particleMat = new THREE6.PointsMaterial({ color: theme.particle, size: id === "sunken_ruins" ? 0.091 : 0.056, transparent: true, opacity: id === "cloud_temple" ? 0.29 : 0.66, depthWrite: false });
  const particles = track(new THREE6.Points(particleGeo, particleMat));
  particles.frustumCulled = false;
  let bolt;
  if (id === "storm_citadel") {
    const pts = [];
    for (let i = 0; i < 8; i++) pts.push(new THREE6.Vector3(-boardX * 0.83 + (rand() - 0.5) * 1.3 - i * 0.29, 9 - i * 1.36, -boardZ * 0.89 + (rand() - 0.5) * 1.18));
    const boltGeo = new THREE6.BufferGeometry().setFromPoints(pts);
    bolt = track(new THREE6.Line(boltGeo, new THREE6.LineBasicMaterial({ color: 10670079, transparent: true, opacity: 0.89 })));
    bolt.visible = false;
  }
  let low = false;
  let lanesActive = [0];
  function update(_dt, t) {
    if (!low && fluidNormal) fluidNormal.offset.set(t * 0.021, t * 0.016);
    if (liquidMat && id === "iron_forge") liquidMat.emissiveIntensity = 0.42 + 0.14 * Math.sin(t * 1.9);
    const pc = low ? Math.floor(particleCount * 0.25) : particleCount;
    for (let i = 0; i < pc; i++) {
      const j = i * 3, u = basePos[j + 1];
      pointPos[j] = basePos[j] + Math.sin(t * 0.58 + i * 3.17) * 0.39 + t * 0.04 % 1;
      pointPos[j + 1] = minFloor - 0.22 + (u + t * (id === "iron_forge" ? 0.46 : 0.22)) % 6;
      pointPos[j + 2] = basePos[j + 2] + Math.cos(t * 0.47 + i * 2.44) * 0.45;
    }
    particleGeo.attributes.position.needsUpdate = true;
    for (let i = 0; i < clouds.length; i++) clouds[i].position.x = clouds[i].userData.anchor + Math.sin(t * 0.17 + i * 2.1) * 0.83;
    if (bolt) bolt.visible = !low && (t % 12.7 < 0.067 || (t + 11.27) % 12.7 < 0.041);
    for (let i = 0; i < laneDecals.length; i++) laneDecals[i].opacity = lanesActive.includes(i) ? 0.66 + Math.sin(t * 2.7) * 0.11 : 0.27;
    for (const socket of sockets) socket.runeMat.opacity = 0.75 + (low ? 0 : Math.sin(t * 2.1 + socket.id) * 0.12);
  }
  return {
    group,
    sockets,
    socketHitMeshes: sockets.map((s) => s.hitMesh),
    corePointLight,
    update,
    setLowFx(enabled) {
      low = enabled;
      sun.castShadow = !enabled;
      particleGeo.setDrawRange(0, enabled ? Math.floor(particleCount * 0.25) : particleCount);
    },
    setActiveLanes(ids) {
      lanesActive = ids;
    },
    getPathLength(lane) {
      return lengths[lane] ?? lengths[0];
    },
    samplePath(t, lane, outPos, outTan) {
      const curve = curves[lane] ?? curves[0];
      curve.getPointAt(unit(t), outPos);
      curve.getTangentAt(unit(t), outTan);
    },
    getSocketBaseY(socketId) {
      return sockets[socketId]?.deckY ?? 0;
    },
    dispose() {
      scene.remove(group);
      for (const mesh of instancedMeshes) mesh.dispose();
      for (const resource of privateResources) resource.dispose();
      sun.shadow.map?.dispose();
      fluidNormal?.dispose();
      scene.background = new THREE6.Color(923435);
      scene.fog = null;
    }
  };
}

// src/campaignModels.ts
import * as THREE7 from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
var stone = 2701888;
var edge = 6517879;
var dark = 2437177;
var gold = 13277008;
var brass = 9986103;
var ink = 1253412;
var wood = 6766898;
var pearl = 16769697;
var solid = new THREE7.MeshStandardMaterial({ vertexColors: true, metalness: 0.24, roughness: 0.69 });
var gleam = new THREE7.MeshStandardMaterial({ vertexColors: true, metalness: 0.38, roughness: 0.45 });
var lumen = new THREE7.MeshBasicMaterial({ vertexColors: true });
var prefabs = /* @__PURE__ */ new Map();
var color = new THREE7.Color();
var pos = new THREE7.Vector3();
var size = new THREE7.Vector3();
var rot = new THREE7.Quaternion();
var euler = new THREE7.Euler();
var transform = new THREE7.Matrix4();
var Sculpture = class {
  constructor(group) {
    this.group = group;
    __publicField(this, "batches", [[], [], []]);
  }
  put(geometry, at, scale, rotation, tone, layer = 0) {
    const shape = geometry.index ? geometry.toNonIndexed() : geometry;
    if (geometry !== shape) geometry.dispose();
    const tint = new Float32Array(shape.attributes.position.count * 3);
    color.setHex(tone);
    for (let i = 0; i < tint.length; i += 3) {
      tint[i] = color.r;
      tint[i + 1] = color.g;
      tint[i + 2] = color.b;
    }
    shape.setAttribute("color", new THREE7.BufferAttribute(tint, 3));
    shape.deleteAttribute("uv");
    pos.set(...at);
    size.set(...scale);
    rot.setFromEuler(euler.set(...rotation));
    shape.applyMatrix4(transform.compose(pos, rot, size));
    this.batches[layer].push(shape);
  }
  // A tapered plate has actual chamfered edges rather than a painted border.
  box(at, scale, tone, rotation = [0, 0, 0], layer = 0) {
    const shape = new THREE7.Shape();
    shape.moveTo(-0.42, -0.5);
    shape.lineTo(0.42, -0.5);
    shape.lineTo(0.5, -0.42);
    shape.lineTo(0.5, 0.42);
    shape.lineTo(0.42, 0.5);
    shape.lineTo(-0.42, 0.5);
    shape.lineTo(-0.5, 0.42);
    shape.lineTo(-0.5, -0.42);
    shape.closePath();
    const g = new THREE7.ExtrudeGeometry(shape, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.043, bevelSegments: 1, curveSegments: 1 });
    g.translate(0, 0, -0.45);
    this.put(g, at, scale, rotation, tone, layer);
  }
  cyl(at, top, bottom, height, tone, sides = 10, rotation = [0, 0, 0], layer = 0) {
    this.put(new THREE7.CylinderGeometry(top, bottom, height, sides), at, [1, 1, 1], rotation, tone, layer);
  }
  gem(at, scale, tone, rotation = [0, 0, 0], layer = 0) {
    this.put(new THREE7.OctahedronGeometry(1, 0), at, scale, rotation, tone, layer);
  }
  egg(at, scale, tone, rotation = [0, 0, 0], layer = 0) {
    this.put(new THREE7.SphereGeometry(1, 10, 7), at, scale, rotation, tone, layer);
  }
  ring(at, radius, tube, tone, rotation = [0, 0, 0], layer = 1) {
    this.put(new THREE7.TorusGeometry(radius, tube, 6, 21), at, [1, 1, 1], rotation, tone, layer);
  }
  line(from, to, radius, tone, layer = 0) {
    const a = new THREE7.Vector3(...from), b = new THREE7.Vector3(...to);
    const delta = b.clone().sub(a);
    rot.setFromUnitVectors(new THREE7.Vector3(0, 1, 0), delta.clone().normalize());
    euler.setFromQuaternion(rot);
    this.cyl(a.add(b).multiplyScalar(0.5).toArray(), radius * 0.91, radius, delta.length(), tone, 7, [euler.x, euler.y, euler.z], layer);
  }
  finish() {
    this.batches.forEach((batch, i) => {
      if (!batch.length) return;
      const mesh = new THREE7.Mesh(mergeGeometries(batch), [solid, gleam, lumen][i]);
      mesh.castShadow = i !== 2;
      mesh.receiveShadow = i !== 2;
      this.group.add(mesh);
      batch.forEach((g) => g.dispose());
    });
  }
};
function segment(parent, name, at) {
  const g = new THREE7.Group();
  g.name = name;
  g.position.set(...at);
  parent.add(g);
  return g;
}
function foot(s, lv, hue, kind) {
  const radius = kind === "mortar" ? 0.7 : 0.59;
  s.cyl([0, 0.08, 0], radius * 0.94, radius * 1.12, 0.16, stone, 8, [0, Math.PI / 8, 0]);
  s.cyl([0, 0.19, 0], radius * 0.86, radius * 0.94, 0.075, edge, 8, [0, Math.PI / 8, 0]);
  s.cyl([0, 0.25, 0], radius * 0.63, radius * 0.86, 0.067, ink, 8, [0, Math.PI / 8, 0]);
  for (let j = 0; j < lv; j++) {
    const x = (j - (lv - 1) * 0.5) * 0.134;
    s.gem([x, 0.17, 0.62], [0.052, 0.044, 0.023], hue, [0, 0, 0], 2);
  }
}
function towerDesign(id, lv) {
  const colors = { mortar: 16751186, venom: 9432974, solar: 16770944, wind: 8975866, arcane: 13210111 };
  if (!(id in colors)) return null;
  const hue = colors[id], g = new THREE7.Group(), s = new Sculpture(g), upgrade = lv - 1;
  foot(s, lv, hue, id);
  const height = id === "mortar" ? 0.52 : id === "venom" ? 0.74 : 1.04;
  const spin = new Sculpture(segment(g, "CampaignRotor", [0, height, 0]));
  if (id === "mortar") {
    s.cyl([0, 0.36, 0], 0.38, 0.48, 0.18, brass, 8);
    s.cyl([0, 0.49, 0], 0.34, 0.4, 0.084, shadowOxide(), 10, [0, 0, 0], 1);
    for (const x of [-0.41, 0.41]) {
      s.box([x, 0.53, 0], [0.14, 0.55, 0.66], wood, [0.63, 0, 0]);
      s.cyl([x, 0.6, 0.02], 0.13, 0.13, 0.092, gold, 9, [0, 0, Math.PI / 2], 1);
    }
    const pitch = -0.75, muzzle = [0, 0.47, 0.45];
    spin.line([0, 0.05, -0.39], muzzle, 0.21 + upgrade * 0.026, dark, 1);
    spin.cyl([0, 0.39, 0.35], 0.24 + upgrade * 0.025, 0.23 + upgrade * 0.025, 0.15, brass, 12, [Math.PI / 2 + pitch, 0, 0], 1);
    spin.cyl(muzzle, 0.194 + upgrade * 0.025, 0.25 + upgrade * 0.025, 0.11, gold, 12, [Math.PI / 2 + pitch, 0, 0], 1);
    spin.cyl([0, 0.506, 0.48], 0.15, 0.15, 0.025, ink, 12, [Math.PI / 2 + pitch, 0, 0]);
    spin.cyl([0, 0.515, 0.49], 0.092, 0.092, 0.032, hue, 10, [Math.PI / 2 + pitch, 0, 0], 2);
    if (lv > 1) for (const x of [-0.49, 0.49]) {
      s.ring([x, 0.38, 0], 0.25, 0.029, gold, [0, Math.PI / 2, 0]);
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3;
        s.line([x, 0.38, 0], [x, 0.38 + 0.235 * Math.sin(a), 0.235 * Math.cos(a)], 0.025, brass, 1);
      }
    }
    if (lv === 3) for (const x of [-0.33, 0.33]) {
      s.line([x, 0.35, -0.28], [x, 0.82, -0.32], 0.065, edge);
      s.gem([x, 0.85, -0.32], [0.104, 0.124, 0.103], hue, [0, 0, 0], 2);
    }
  } else if (id === "venom") {
    s.cyl([0, 0.42, 0], 0.34, 0.3, 0.31, wood, 8);
    s.cyl([0, 0.6, 0], 0.36, 0.31, 0.085, brass, 12, [0, 0, 0], 1);
    spin.egg([0, 0.08, 0], [0.31, 0.36, 0.31], 2578743);
    spin.gem([0, 0.13, 0.268], [0.157, 0.226, 0.071], hue, [0, 0, 0.3], 2);
    spin.cyl([0, 0.42, 0], 0.15, 0.19, 0.087, brass, 9, [0, 0, 0], 1);
    spin.gem([0, 0.5, 0], [0.11, 0.11, 0.11], 6642317);
    for (let i = 0; i < 3 + upgrade * 2; i++) {
      const a = i * Math.PI * 2 / (3 + upgrade * 2);
      const x = Math.sin(a), z = Math.cos(a);
      s.line([x * 0.275, 0.31, z * 0.275], [x * 0.48, 0.79, z * 0.48], 0.052, wood);
      s.line([x * 0.48, 0.79, z * 0.48], [x * 0.3, 1.11, z * 0.3], 0.035, gold, 1);
      if (lv > 1) s.gem([x * 0.48, 0.81, z * 0.48], [0.067, 0.113, 0.066], hue, [0, a, 0], 2);
    }
  } else if (id === "solar") {
    s.cyl([0, 0.46, 0], 0.26, 0.37, 0.36, 14532753, 6);
    s.cyl([0, 0.69, 0], 0.32, 0.25, 0.13, gold, 8, [0, 0, 0], 1);
    s.cyl([0, 0.83, 0], 0.18, 0.27, 0.21, 14064218, 8);
    spin.cyl([0, 0.055, 0], 0.32 + upgrade * 0.04, 0.33 + upgrade * 0.04, 0.087, gold, 15, [Math.PI / 2, 0, 0], 1);
    spin.cyl([0, 0.055, 0.049], 0.23 + upgrade * 0.04, 0.24 + upgrade * 0.04, 0.027, 16758606, 15, [Math.PI / 2, 0, 0], 1);
    spin.gem([0, 0.055, 0.087], [0.168, 0.168, 0.038], hue, [0, 0, 0], 2);
    for (let j = 0; j < 8 + upgrade * 2; j++) {
      const a = j * Math.PI * 2 / (8 + upgrade * 2), r = 0.39 + upgrade * 0.047;
      spin.gem([Math.cos(a) * r, 0.055 + Math.sin(a) * r, 0], [0.086, 0.045, 0.043], gold, [0, 0, a], 1);
    }
    if (lv > 1) {
      spin.ring([0, 0.055, 0], 0.5 + upgrade * 0.027, 0.019, hue, [0, 0, 0], 2);
      for (const x of [-1, 1]) s.cyl([x * 0.41, 0.43, 0], 0.105, 0.132, 0.31, 15254152, 6);
    }
    if (lv === 3) for (const side of [-1, 1]) s.gem([side * 0.44, 0.69, 0], [0.088, 0.23, 0.083], hue, [0, 0, side * 0.18], 2);
  } else if (id === "wind") {
    s.cyl([0, 0.51, 0], 0.129, 0.29, 0.53, 5593944, 8);
    s.cyl([0, 0.8, 0], 0.225, 0.19, 0.124, gold, 10, [0, 0, 0], 1);
    s.cyl([0, 0.94, 0], 0.09, 0.138, 0.2, wood, 8);
    spin.cyl([0, 0.07, 0], 0.122, 0.138, 0.09, gold, 9);
    for (let j = 0; j < 3 + upgrade; j++) {
      const a = j * Math.PI * 2 / (3 + upgrade), x = Math.sin(a), z = Math.cos(a), r = 0.45 + upgrade * 0.064;
      spin.line([0, 0.063, 0], [x * r, 0.042, z * r], 0.031, gold, 1);
      spin.box([x * r * 0.74, 0.085, z * r * 0.74], [0.265 + upgrade * 0.022, 0.15, 0.09], 6271164, [0, a + 0.62, 0]);
      spin.gem([x * r, 0.09, z * r], [0.074, 0.093, 0.074], hue, [0, a, 0], 2);
      spin.box([x * r * 0.68, 0.088, z * r * 0.68], [0.25 + 0.027 * upgrade, 0.032, 0.096], 13496024, [0, a + 0.65, 0.19]);
    }
    if (lv > 1) s.ring([0, 0.82, 0], 0.39 + upgrade * 0.04, 0.019, 11070943, [Math.PI / 2, 0, 0], 2);
    if (lv === 3) for (const x of [-0.34, 0.34]) s.line([x, 0.34, 0], [x * 0.51, 0.9, 0], 0.045, brass, 1);
  } else {
    s.cyl([0, 0.43, 0], 0.235, 0.34, 0.32, 4799078, 6);
    s.cyl([0, 0.62, 0], 0.3, 0.245, 0.105, brass, 6, [0, Math.PI / 6, 0], 1);
    for (let j = 0; j < 3 + upgrade; j++) {
      const a = j * Math.PI * 2 / (3 + upgrade), x = Math.sin(a), z = Math.cos(a);
      s.line([x * 0.26, 0.59, z * 0.26], [x * 0.43, 0.96, z * 0.43], 0.041, 5585776);
      s.line([x * 0.43, 0.96, z * 0.43], [x * 0.29, 1.22, z * 0.29], 0.039, gold, 1);
      s.gem([x * 0.29, 1.24, z * 0.29], [0.05, 0.08, 0.05], hue, [0, 0, 0], 2);
    }
    spin.gem([0, 0.08, 0], [0.21 + upgrade * 0.023, 0.35 + upgrade * 0.038, 0.21 + upgrade * 0.023], hue, [0, 0.3, 0.18], 2);
    spin.ring([0, 0.04, 0], 0.286 + upgrade * 0.04, 0.022, gold, [Math.PI * 0.32, 0, 0.47]);
    if (lv > 1) spin.ring([0, 0.04, 0], 0.321 + upgrade * 0.04, 0.015, hue, [Math.PI * 0.68, 0, -0.49], 2);
    if (lv === 3) spin.ring([0, 0.04, 0], 0.39, 0.018, gold, [Math.PI * 0.48, 0, 0.07]);
  }
  s.finish();
  spin.finish();
  return g;
}
function shadowOxide() {
  return 6504507;
}
function makeCampaignTower(id, level) {
  const key2 = `tower:${id}:${level}`;
  if (!prefabs.has(key2)) {
    const item = towerDesign(id, level);
    if (!item) return null;
    prefabs.set(key2, item);
  }
  return prefabs.get(key2).clone(true);
}
var hues = {
  vanguard: [3822682, 12042658, 16169572],
  burrower: [7952203, 10586465, 15379035],
  medic: [3697242, 13355681, 11075523],
  glider: [4481916, 9552075, 11595004],
  splitter: [6636144, 9924513, 16036859],
  war_drum: [8471617, 12879957, 16742493]
};
function enemyDesign(role) {
  const tones = hues[role];
  if (!tones) return null;
  const [main, trim, lit] = tones;
  const g = new THREE7.Group();
  const spine = segment(g, "Torso", [0, 0.48, 0]);
  const s = new Sculpture(spine);
  if (role === "burrower") {
    s.egg([0, -0.11, -0.04], [0.3, 0.28, 0.53], 5718074);
    for (let j = 0; j < 6; j++) {
      const z = 0.34 - j * 0.151, r = 0.11 + 0.14 * Math.sin((j + 0.4) / 6 * Math.PI);
      s.gem([0, 0.08 - 0.03 * Math.abs(j - 2), z], [r, 0.181, r * 0.8], j % 2 ? main : trim, [0.37, 0, 0]);
      for (const d of [-1, 1]) s.gem([d * (r - 0.035), 5e-3, z - 0.024], [0.14, 0.14, 0.123], main, [0.32, 0, d * 0.25]);
    }
    s.gem([0, -0.12, 0.455], [0.245, 0.17, 0.24], main, [0.15, 0, 0]);
    for (const d of [-1, 1]) {
      s.gem([d * 0.16, -0.08, 0.553], [0.045, 0.037, 0.035], lit, [0, 0, 0], 2);
      s.gem([d * 0.22, -0.24, 0.43], [0.08, 0.06, 0.22], trim, [0, d * 0.1, 0]);
    }
  } else if (role === "glider") {
    s.gem([0, 0.43, 0.04], [0.18, 0.32, 0.205], main, [Math.PI * 0.26, 0, 0]);
    s.gem([0, 0.47, 0.33], [0.118, 0.128, 0.152], trim, [Math.PI * 0.3, 0, 0]);
    s.gem([0, 0.432, 0.45], [0.037, 0.041, 0.099], gold, [0, 0, 0], 1);
    s.gem([0, 0.35, -0.29], [0.1, 0.057, 0.4], trim, [0.19, 0, 0]);
    for (const side of [-1, 1]) {
      const p = segment(spine, side < 0 ? "LeftWing" : "RightWing", [side * 0.09, 0.42, 0.01]);
      const wing = new Sculpture(p);
      for (let j = 0; j < 5; j++) {
        wing.box([side * (0.155 + j * 0.106), -7e-3 - j * 0.035, -0.035 - j * 0.074], [0.14, 0.045, 0.41 - j * 0.037], j % 2 ? main : trim, [0, side * 0.42, side * -0.14]);
        wing.line([side * 0.02, -0.013, 0.1], [side * (0.2 + j * 0.098), -0.025 - j * 0.017, 0.12 - j * 0.095], 0.017, lit, 2);
      }
      wing.finish();
    }
    for (const side of [-1, 1]) {
      s.gem([side * 0.059, 0.497, 0.414], [0.022, 0.019, 0.021], lit, [0, 0, 0], 2);
    }
    s.ring([0, -0.24, 0], 0.29, 0.016, main, [Math.PI / 2, 0, 0]);
  } else if (role === "splitter") {
    s.egg([0, 0.16, 0], [0.35, 0.27, 0.33], main);
    s.gem([0, 0.28, 0.26], [0.127, 0.259, 0.113], lit, [0, 0, 0.18], 2);
    for (const side of [-1, 1]) {
      s.gem([side * 0.27, 0.35, 0.03], [0.23, 0.39, 0.16], trim, [0, 0, side * -0.42]);
      s.gem([side * 0.26, 0.29, -0.19], [0.17, 0.32, 0.14], main, [0.2, 0, side * -0.33]);
      s.gem([side * 0.23, 0.3, 0.186], [0.087, 0.255, 0.068], lit, [0, 0, side * -0.35], 2);
      s.line([side * 0.14, 0.15, 0.01], [side * 0.42, -0.205, 0.26], 0.053, dark);
      s.gem([side * 0.43, -0.23, 0.32], [0.115, 0.069, 0.159], trim);
    }
    s.gem([0, 0.44, -0.08], [0.11, 0.27, 0.13], main, [0.22, 0, 0.07]);
  } else {
    const helm = role === "vanguard", drum = role === "war_drum";
    s.cyl([0, 0.17, 0], helm ? 0.27 : 0.22, 0.27, 0.38, main, 8);
    s.box([0, 0.36, 0.038], [helm ? 0.49 : 0.4, 0.31, 0.28], main);
    s.line([-0.186, 0.298, 0.202], [0.189, 0.111, 0.19], 0.047, trim);
    s.gem([0, 0.125, 0.175], [0.072, 0.055, 0.044], gold, [0, 0, 0], 1);
    if (helm) {
      for (const d of [-1, 1]) {
        s.box([d * 0.268, 0.382, 0.015], [0.22, 0.176, 0.29], trim, [0, 0, -d * 0.21]);
        s.box([d * 0.155, 0.099, 0.119], [0.2, 0.3, 0.083], 5335652, [0.12, 0, d * 0.18]);
      }
    } else {
      s.box([0, 0.15, -0.165], [0.38, 0.54, 0.061], drum ? 6505032 : 5405287, [0.18, 0, 0]);
    }
    const head = new Sculpture(segment(spine, "HeadPivot", [0, 0.63, 0]));
    head.egg([0, 0, 0], [0.15, 0.151, 0.134], helm ? 4280148 : 11705215);
    if (role === "medic") {
      head.cyl([0, 0.082, 0], 0.135, 0.29, 0.106, trim, 10);
      head.cyl([0, 0.149, 0], 0.075, 0.13, 0.093, main, 8);
      head.ring([0, 0.032, 0], 0.26, 0.011, gold, [Math.PI / 2, 0, 0]);
      head.gem([0, -0.045, 0.12], [0.097, 0.075, 0.036], pearl);
    } else if (helm) {
      head.cyl([0, 0.102, 0], 0.105, 0.171, 0.121, main, 7);
      head.box([0, -0.019, 0.133], [0.232, 0.089, 0.061], trim);
      head.gem([0, 0.017, 0.159], [0.108, 0.027, 0.035], lit, [0, 0, 0], 2);
      head.gem([0, 0.206, -0.017], [0.054, 0.13, 0.076], 11355709, [0.17, 0, 0]);
    } else {
      head.box([0, 0.045, 0.07], [0.28, 0.054, 0.192], main, [0.06, 0, 0]);
      head.gem([0, 0.171, -0.047], [0.09, 0.105, 0.135], lit, [0.15, 0, 0], 2);
    }
    head.finish();
    for (const d of [-1, 1]) {
      const leg = new Sculpture(segment(g, d < 0 ? "LeftLeg" : "RightLeg", [d * 0.125, 0.43, 0]));
      leg.cyl([0, -0.165, 0], 0.099, 0.078, 0.29, drum ? dark : main, 7);
      leg.box([0, -0.345, 0.041], [0.16, 0.117, 0.226], trim, [0.07, 0, 0]);
      if (helm) leg.box([0, -0.16, 0.055], [0.16, 0.182, 0.073], trim, [0.13, 0, 0]);
      leg.finish();
      const arm = new Sculpture(segment(spine, d < 0 ? "LeftArm" : "RightArm", [d * 0.263, 0.359, 0]));
      arm.cyl([d * 0.02, -0.14, 0.013], 0.095, 0.064, 0.293, main, 7, [0, 0, d * 0.12]);
      arm.egg([d * 0.037, -0.287, 0.048], [0.072, 0.068, 0.066], trim);
      if (helm && d > 0) {
        arm.line([0.038, -0.51, 0.096], [0.038, 0.43, 0.096], 0.033, wood);
        arm.gem([0.038, 0.49, 0.094], [0.077, 0.155, 0.035], trim, [0, 0, 0], 1);
      } else if (role === "medic" && d > 0) {
        arm.line([0.06, -0.47, 0.07], [0.06, 0.41, 0.07], 0.031, wood);
        arm.ring([0.06, 0.47, 0.07], 0.11, 0.022, trim);
        arm.gem([0.06, 0.46, 0.072], [0.058, 0.088, 0.05], lit, [0, 0, 0], 2);
      } else if (drum) {
        arm.line([d * 0.037, -0.287, 0.048], [d * 0.012, -0.25, 0.25], 0.023, trim);
      }
      arm.finish();
    }
    if (drum) {
      s.cyl([0, 0.2, 0.283], 0.244, 0.249, 0.142, 10374707, 12, [Math.PI / 2, 0, 0]);
      s.cyl([0, 0.2, 0.359], 0.232, 0.249, 0.065, trim, 12, [Math.PI / 2, 0, 0]);
      s.ring([0, 0.2, 0.4], 0.206, 0.028, lit, [0, 0, 0], 2);
      s.gem([0, 0.21, 0.407], [0.093, 0.084, 0.027], 9325640, [0, 0, 0], 1);
    } else if (role === "medic") {
      s.box([0, 0.147, -0.241], [0.25, 0.297, 0.195], 9139533);
      s.gem([0, 0.18, 0.167], [0.046, 0.066, 0.035], lit, [0, 0, 0], 2);
    } else {
      s.gem([0, 0.335, 0.187], [0.185, 0.174, 0.073], trim, [0.16, 0, 0], 1);
      s.gem([0, 0.322, 0.238], [0.061, 0.099, 0.026], lit, [0, 0, 0], 2);
    }
  }
  s.finish();
  return g;
}
function makeCampaignEnemy(role) {
  const key2 = `enemy:${role}`;
  if (!prefabs.has(key2)) {
    const item = enemyDesign(role);
    if (!item) return null;
    prefabs.set(key2, item);
  }
  return prefabs.get(key2).clone(true);
}
function bossDesign(ability, lit) {
  const g = new THREE7.Group();
  const armor = ability === "armor", brood = ability === "swarm";
  const main = armor ? 5523785 : brood ? 4209245 : 4938351;
  const trim = armor ? 11633234 : brood ? 10974597 : 11573616;
  const torso = segment(g, "Torso", [0, 0.72, 0]), s = new Sculpture(torso);
  s.cyl([0, 0.37, 0], armor ? 0.48 : 0.34, armor ? 0.39 : 0.29, 0.64, main, 8);
  s.box([0, 0.75, -0.031], [armor ? 0.94 : 0.7, 0.54, brood ? 0.55 : 0.51], main, [0.05, 0, 0]);
  s.cyl([0, 0.24, 0], 0.39, 0.42, 0.091, trim, 9, [0, 0, 0], 1);
  s.gem([0, 0.74, 0.284], [armor ? 0.37 : 0.28, 0.29, 0.122], trim, [0.14, 0, 0], 1);
  s.gem([0, 0.75, 0.39], [0.136, 0.168, 0.072], lit, [0, 0, 0], 2);
  for (const d of [-1, 1]) {
    s.box([d * 0.22, 0.126, 0.181], [0.28, 0.49, 0.14], main, [0.11, 0, d * 0.24]);
    s.gem([d * 0.23, 0.19, 0.231], [0.11, 0.25, 0.078], trim, [0.06, 0, d * 0.15]);
    s.box([d * 0.45, 0.83, 0], [armor ? 0.43 : 0.31, 0.25, 0.44], trim, [0, 0, d * 0.23], 1);
    if (armor) {
      s.gem([d * 0.56, 1.06, 0.03], [0.22, 0.32, 0.23], main, [0.24, 0, d * 0.2]);
      s.gem([d * 0.61, 1.2, 0.05], [0.08, 0.16, 0.07], lit, [0.1, 0, d * 0.16], 2);
    } else if (brood) {
      for (let i = 0; i < 3; i++) {
        const y = 0.89 + i * 0.263, x = d * (0.53 + i * 0.1);
        s.gem([x, y, -0.29 - i * 0.08], [0.137, 0.46, 0.15], i % 2 ? main : trim, [0.23, 0, d * 0.55]);
        s.gem([x + d * 0.093, y + 0.18, -0.27 - i * 0.08], [0.051, 0.187, 0.055], lit, [0.23, 0, d * 0.55], 2);
      }
    } else {
      s.box([d * 0.38, 0.76, -0.23], [0.13, 0.76, 0.084], 4345968, [0.32, 0, d * 0.33]);
      s.gem([d * 0.58, 1.02, -0.19], [0.2, 0.22, 0.11], trim, [0.23, 0, d * 0.31]);
    }
    const l = new Sculpture(segment(g, d < 0 ? "LeftLeg" : "RightLeg", [d * 0.217, 0.67, 0]));
    l.cyl([0, -0.235, 0], 0.187, 0.13, 0.45, main, 8);
    l.box([0, -0.54, 0.109], [0.26, 0.2, 0.38], trim, [0.12, 0, 0]);
    l.gem([0, -0.264, 0.109], [0.131, 0.19, 0.1], trim, [0.06, 0, 0], 1);
    l.finish();
    const a = new Sculpture(segment(torso, d < 0 ? "LeftArm" : "RightArm", [d * 0.466, 0.777, 0]));
    a.cyl([d * 0.025, -0.225, 0.016], 0.148, 0.112, 0.38, main, 8, [0, 0, d * 0.102]);
    a.box([d * 0.043, -0.322, 0.082], [0.209, 0.216, 0.188], trim, [0.09, 0, 0], 1);
    a.egg([d * 0.045, -0.449, 0.045], [0.122, 0.104, 0.123], main);
    a.finish();
  }
  const helmet = new Sculpture(segment(torso, "HeadPivot", [0, 1.1, 0]));
  helmet.cyl([0, 0.08, 0], 0.155, 0.246, 0.268, main, 8);
  helmet.gem([0, 0.04, 0.191], [0.204, 0.173, 0.12], trim, [0, 0, 0], 1);
  for (const d of [-1, 1]) helmet.gem([d * 0.086, 0.111, 0.293], [0.049, 0.027, 0.012], lit, [0, 0, d * 0.25], 2);
  helmet.finish();
  const crown = new Sculpture(segment(torso, "PlumePivot", [0, 1.31, 0]));
  if (armor) {
    crown.cyl([0, 0.04, 0], 0.169, 0.229, 0.1, trim, 8, [0, 0, 0], 1);
    for (const d of [-1, 1]) {
      crown.gem([d * 0.201, 0.134, -0.03], [0.071, 0.26, 0.082], trim, [0.23, 0, d * -0.3], 1);
    }
  } else if (brood) {
    crown.gem([0, 0.16, 0.01], [0.135, 0.35, 0.11], lit, [0.17, 0, 0], 2);
    crown.gem([0, 0.12, -0.17], [0.115, 0.245, 0.15], main, [0.13, 0, 0]);
  } else {
    for (const d of [-1, 1]) crown.gem([d * 0.113, 0.256, -0.11], [0.082, 0.57, 0.081], main, [0.44, 0, d * -0.26]);
    crown.gem([0, 0.354, -0.04], [0.064, 0.405, 0.059], lit, [0.45, 0, 0.07], 2);
  }
  crown.finish();
  const weapon = new Sculpture(segment(torso, "WeaponPivot", [0.47, 0.39, 0.072]));
  if (armor) {
    weapon.line([0.066, -0.31, 0.018], [0.088, 0.5, 0.025], 0.057, wood);
    weapon.gem([0.073, 0.55, 0.03], [0.27, 0.197, 0.21], trim, [0.08, 0, 0.13], 1);
    weapon.gem([0.073, 0.67, 0.03], [0.158, 0.085, 0.134], lit, [0, 0, 0], 2);
  } else if (brood) {
    weapon.line([0.111, -0.33, 0.01], [0.102, 0.61, 0.01], 0.037, trim, 1);
    weapon.ring([0.102, 0.66, 0.02], 0.195, 0.035, trim, [0.13, 0, 0.05]);
    weapon.gem([0.102, 0.66, 0.041], [0.084, 0.132, 0.077], lit, [0, 0.12, 0], 2);
  } else {
    weapon.line([0.112, -0.48, 0.05], [0.112, 0.65, 0.05], 0.037, wood);
    weapon.gem([0.11, 0.75, 0.05], [0.177, 0.285, 0.052], trim, [0, 0, -0.22], 1);
    weapon.gem([0.156, 0.773, 0.076], [0.071, 0.171, 0.013], lit, [0, 0, -0.19], 2);
  }
  weapon.finish();
  s.finish();
  return g;
}
function makeCampaignBoss(ability, accent) {
  const lit = accent ?? { armor: 16756069, swarm: 15308779, haste: 10213119 }[ability];
  const key2 = `boss:${ability}:${lit}`;
  if (!prefabs.has(key2)) prefabs.set(key2, bossDesign(ability, lit));
  return prefabs.get(key2).clone(true);
}

// src/game.ts
var GameController = class {
  constructor(scene, camera, assets, audio, initialStageId, initialCompleted, initialLowFx, onHudChange, onVictory, onStageChanged, onLowFxChanged) {
    __publicField(this, "scene");
    __publicField(this, "camera");
    __publicField(this, "assets");
    __publicField(this, "audio");
    __publicField(this, "onHudChange");
    __publicField(this, "onVictory");
    __publicField(this, "onStageChanged");
    __publicField(this, "onLowFxChanged");
    __publicField(this, "stageId");
    __publicField(this, "stageConfig");
    __publicField(this, "world");
    __publicField(this, "completedStages");
    __publicField(this, "screen", "title");
    __publicField(this, "gold");
    __publicField(this, "coreHp");
    __publicField(this, "waveIndex", 0);
    __publicField(this, "endless", false);
    __publicField(this, "endlessBest", readEndlessBest());
    __publicField(this, "endlessWaveCache");
    __publicField(this, "waveActive", false);
    __publicField(this, "paused", false);
    __publicField(this, "menuPaused", false);
    __publicField(this, "waveClock", new WaveClock());
    __publicField(this, "speed", 1);
    __publicField(this, "beaconRemaining", 0);
    __publicField(this, "beaconCooldown", 0);
    __publicField(this, "runStars", 0);
    __publicField(this, "stageStars", readStageStars());
    __publicField(this, "lowFx", false);
    __publicField(this, "kills", 0);
    __publicField(this, "selectedSocketId", null);
    __publicField(this, "elapsed", 0);
    __publicField(this, "towers", /* @__PURE__ */ new Map());
    __publicField(this, "enemies", []);
    __publicField(this, "nextEnemyId", 1);
    __publicField(this, "pendingSpawns", []);
    __publicField(this, "waveElapsed", 0);
    __publicField(this, "arrows", []);
    __publicField(this, "boltGeometry", new THREE8.CylinderGeometry(0.035, 0.035, 0.65, 6));
    __publicField(this, "boltMaterials", /* @__PURE__ */ new Map());
    __publicField(this, "mortarShots", []);
    __publicField(this, "campaignBeams", []);
    __publicField(this, "pulseVfx", []);
    __publicField(this, "lightningVfx", []);
    __publicField(this, "sparks", []);
    __publicField(this, "waveRouteVisual");
    __publicField(this, "reduceMotion", window.matchMedia("(prefers-reduced-motion: reduce)"));
    __publicField(this, "rangeGroup");
    __publicField(this, "rangeFill");
    __publicField(this, "rangeFillMat");
    __publicField(this, "rangeOutlineMat");
    __publicField(this, "rangeShapes");
    __publicField(this, "upgradeOutline");
    __publicField(this, "upgradeOutlineMat");
    __publicField(this, "selectedRingGroup");
    __publicField(this, "selectedRingMat");
    __publicField(this, "selectedRingInner");
    __publicField(this, "selectedRingPips");
    __publicField(this, "coreHitFlash", 0);
    __publicField(this, "hudDirty", true);
    __publicField(this, "lastHudPush", 0);
    __publicField(this, "tmpVec", new THREE8.Vector3());
    __publicField(this, "tmpTan", new THREE8.Vector3());
    this.scene = scene;
    this.camera = camera;
    this.assets = assets;
    this.audio = audio;
    this.stageId = initialStageId;
    this.stageConfig = STAGES[initialStageId];
    this.completedStages = { ...initialCompleted };
    this.lowFx = initialLowFx;
    this.onHudChange = onHudChange;
    this.onVictory = onVictory;
    this.onStageChanged = onStageChanged;
    this.onLowFxChanged = onLowFxChanged;
    this.gold = this.stageConfig.startingGold;
    this.coreHp = this.stageConfig.maxCoreHp;
    this.world = this.buildWorldForStage(initialStageId);
    this.world.setLowFx(this.lowFx);
    this.waveRouteVisual = new WaveRouteVisual(scene);
    this.rangeGroup = new THREE8.Group();
    this.rangeGroup.visible = false;
    this.scene.add(this.rangeGroup);
    this.rangeFillMat = new THREE8.MeshBasicMaterial({
      color: 16569165,
      transparent: true,
      opacity: 0.13,
      side: THREE8.DoubleSide,
      depthWrite: false
    });
    this.rangeFill = new THREE8.Mesh(new THREE8.CircleGeometry(1, 48), this.rangeFillMat);
    this.rangeFill.rotation.x = -Math.PI / 2;
    this.rangeGroup.add(this.rangeFill);
    this.rangeOutlineMat = new THREE8.MeshBasicMaterial({
      color: 16569165,
      transparent: true,
      opacity: 0.88,
      side: THREE8.DoubleSide,
      depthWrite: false
    });
    this.rangeShapes = Object.fromEntries(TOWER_ORDER.map((id) => [id, this.createTowerRangeShape(id, this.rangeOutlineMat)]));
    for (const grp of Object.values(this.rangeShapes)) {
      grp.visible = false;
      this.rangeGroup.add(grp);
    }
    this.upgradeOutlineMat = new THREE8.MeshBasicMaterial({
      color: 6809849,
      transparent: true,
      opacity: 0.55,
      side: THREE8.DoubleSide,
      depthWrite: false
    });
    this.upgradeOutline = new THREE8.Mesh(new THREE8.RingGeometry(0.97, 1, 56), this.upgradeOutlineMat);
    this.upgradeOutline.rotation.x = -Math.PI / 2;
    this.upgradeOutline.position.y = 0.015;
    this.upgradeOutline.visible = false;
    this.rangeGroup.add(this.upgradeOutline);
    this.selectedRingGroup = new THREE8.Group();
    this.selectedRingGroup.visible = false;
    this.scene.add(this.selectedRingGroup);
    this.selectedRingMat = new THREE8.MeshBasicMaterial({
      color: 16569165,
      transparent: true,
      opacity: 0.92,
      side: THREE8.DoubleSide,
      depthWrite: false
    });
    this.selectedRingInner = new THREE8.Mesh(new THREE8.RingGeometry(0.86, 1.02, 8), this.selectedRingMat);
    this.selectedRingInner.rotation.x = -Math.PI / 2;
    this.selectedRingGroup.add(this.selectedRingInner);
    this.selectedRingPips = new THREE8.Group();
    const pipShape = new THREE8.Shape();
    pipShape.moveTo(0, 0.22);
    pipShape.lineTo(0.14, 0);
    pipShape.lineTo(0, -0.14);
    pipShape.lineTo(-0.14, 0);
    pipShape.closePath();
    const pipGeo = new THREE8.ShapeGeometry(pipShape);
    pipGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const ang = i * Math.PI / 2;
      const pip = new THREE8.Mesh(pipGeo, this.selectedRingMat);
      pip.position.set(Math.sin(ang) * 1.15, 0.01, Math.cos(ang) * 1.15);
      pip.rotation.y = ang;
      this.selectedRingPips.add(pip);
    }
    this.selectedRingGroup.add(this.selectedRingPips);
    this.syncActiveLanesVisual();
  }
  createTowerRangeShape(towerId, mat) {
    const g = new THREE8.Group();
    g.position.y = 0.012;
    if (towerId === "arrow") {
      const ring = new THREE8.Mesh(new THREE8.RingGeometry(0.955, 1, 56), mat);
      ring.rotation.x = -Math.PI / 2;
      g.add(ring);
      const tri = new THREE8.Shape();
      tri.moveTo(-0.045, 0.99);
      tri.lineTo(0.045, 0.99);
      tri.lineTo(0, 1.08);
      tri.closePath();
      const triGeo = new THREE8.ShapeGeometry(tri);
      triGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const m = new THREE8.Mesh(triGeo, mat);
        m.rotation.y = i * Math.PI / 4;
        g.add(m);
      }
    } else if (towerId === "frost") {
      const hex = new THREE8.Mesh(new THREE8.RingGeometry(0.94, 1, 6), mat);
      hex.rotation.x = -Math.PI / 2;
      g.add(hex);
      const hexInner = new THREE8.Mesh(new THREE8.RingGeometry(0.86, 0.89, 6), mat);
      hexInner.rotation.x = -Math.PI / 2;
      g.add(hexInner);
      const dia = new THREE8.Shape();
      dia.moveTo(0, 0.98);
      dia.lineTo(0.045, 1.04);
      dia.lineTo(0, 1.1);
      dia.lineTo(-0.045, 1.04);
      dia.closePath();
      const diaGeo = new THREE8.ShapeGeometry(dia);
      diaGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 6; i++) {
        const m = new THREE8.Mesh(diaGeo, mat);
        m.rotation.y = i * Math.PI / 3;
        g.add(m);
      }
    } else if (towerId === "thunder") {
      const sq1 = new THREE8.Mesh(new THREE8.RingGeometry(0.94, 0.99, 4), mat);
      sq1.rotation.x = -Math.PI / 2;
      g.add(sq1);
      const sq2 = new THREE8.Mesh(new THREE8.RingGeometry(0.94, 0.99, 4), mat);
      sq2.rotation.x = -Math.PI / 2;
      sq2.rotation.z = Math.PI / 4;
      g.add(sq2);
      const spike = new THREE8.Shape();
      spike.moveTo(-0.032, 0.96);
      spike.lineTo(0.032, 0.96);
      spike.lineTo(0, 1.11);
      spike.closePath();
      const spikeGeo = new THREE8.ShapeGeometry(spike);
      spikeGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const m = new THREE8.Mesh(spikeGeo, mat);
        m.rotation.y = i * Math.PI / 4;
        g.add(m);
      }
    } else if (towerId === "blade") {
      const ring = new THREE8.Mesh(new THREE8.RingGeometry(0.95, 1, 32), mat);
      ring.rotation.x = -Math.PI / 2;
      g.add(ring);
      const tooth = new THREE8.Shape();
      tooth.moveTo(-0.06, 0.98);
      tooth.lineTo(0.02, 0.98);
      tooth.lineTo(0.09, 1.09);
      tooth.closePath();
      const toothGeo = new THREE8.ShapeGeometry(tooth);
      toothGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const m = new THREE8.Mesh(toothGeo, mat);
        m.rotation.y = i * Math.PI / 4;
        g.add(m);
      }
    } else {
      const outer = new THREE8.Mesh(new THREE8.RingGeometry(0.96, 1, 56), mat);
      outer.rotation.x = -Math.PI / 2;
      g.add(outer);
      const inner = new THREE8.Mesh(new THREE8.RingGeometry(0.84, 0.875, 56), mat);
      inner.rotation.x = -Math.PI / 2;
      g.add(inner);
      const bar = new THREE8.Shape();
      bar.moveTo(-0.018, 0.87);
      bar.lineTo(0.018, 0.87);
      bar.lineTo(0.018, 1.04);
      bar.lineTo(-0.018, 1.04);
      bar.closePath();
      const barGeo = new THREE8.ShapeGeometry(bar);
      barGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const m = new THREE8.Mesh(barGeo, mat);
        m.rotation.y = i * Math.PI / 4;
        g.add(m);
      }
    }
    return g;
  }
  buildWorldForStage(stageId) {
    if (stageId === "mirror_lake") {
      return createMirrorLakeWorld(this.scene, this.assets);
    }
    if (stageId === "plum_pass") {
      return createPlumPassWorld(this.scene, this.assets);
    }
    return stageId === "snow_bastion" ? createDioramaWorld(this.scene, this.assets) : createCampaignWorld(this.scene, this.assets, STAGES[stageId]);
  }
  syncFlankWarningVisual() {
    const passWorld = this.world;
    if (typeof passWorld.setFlankWarningState !== "function") return;
    if (this.waveIndex < 2) {
      passWorld.setFlankWarningState("dormant");
    } else if (this.waveIndex === 2 && !this.waveActive) {
      passWorld.setFlankWarningState("imminent");
    } else {
      passWorld.setFlankWarningState("active");
    }
  }
  currentWave() {
    const waves = this.stageConfig.waves;
    if (!this.endless) return waves[Math.min(this.waveIndex, waves.length - 1)];
    if (this.endlessWaveCache?.wave !== this.waveIndex + 1) this.endlessWaveCache = makeEndlessWave(this.waveIndex);
    return this.endlessWaveCache;
  }
  routePreview() {
    if (!this.endless) return getApproachPreview(this.stageConfig.waves, this.waveIndex);
    return getApproachPreview([this.currentWave()], 0).map((route) => ({ ...route, firstUse: this.waveIndex === 0 }));
  }
  syncActiveLanesVisual() {
    const waveDef = this.currentWave();
    const laneSet = /* @__PURE__ */ new Set();
    for (const grp of waveDef.groups) {
      laneSet.add(grp.lane ?? 0);
    }
    this.world.setActiveLanes(Array.from(laneSet));
  }
  getUpcomingApproaches() {
    return this.waveRouteVisual.root.visible ? this.routePreview() : [];
  }
  showUpcomingApproaches() {
    this.waveRouteVisual.show(this.world, `${this.stageId}:${this.endless}:${this.waveIndex}`, this.routePreview());
  }
  setLowFx(enabled) {
    this.lowFx = enabled;
    this.world.setLowFx(enabled);
    this.onLowFxChanged(enabled);
    this.hudDirty = true;
    this.pushHud(true);
  }
  toggleLowFx() {
    this.audio.unlock();
    this.audio.play("ui");
    this.setLowFx(!this.lowFx);
    return this.lowFx;
  }
  setCompletedStages(completed) {
    this.completedStages = Object.fromEntries(STAGE_ORDER.map((id) => [id, Boolean(this.completedStages[id] || completed[id])]));
    this.hudDirty = true;
    this.pushHud(true);
  }
  resetSimulationState() {
    for (const t of this.towers.values()) {
      const sock = this.world.sockets[t.socketId];
      if (sock) {
        this.removeTowerEvolution(t);
        sock.root.remove(t.model);
        sock.towerGroup = null;
        sock.runeRing.visible = true;
      }
    }
    this.towers.clear();
    for (const e of this.enemies) {
      this.scene.remove(e.model);
    }
    this.enemies = [];
    this.pendingSpawns = [];
    this.nextEnemyId = 1;
    for (const a of this.arrows) this.scene.remove(a.mesh);
    this.arrows = [];
    for (const shot of this.mortarShots) this.removeMortar(shot);
    this.mortarShots = [];
    for (const beam of this.campaignBeams) this.removeBeam(beam);
    this.campaignBeams = [];
    for (const p of this.pulseVfx) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mat.dispose();
    }
    this.pulseVfx = [];
    for (const l of this.lightningVfx) {
      this.scene.remove(l.line);
      l.line.geometry.dispose();
      l.mat.dispose();
    }
    this.lightningVfx = [];
    for (const s of this.sparks) {
      this.scene.remove(s.mesh);
      s.mesh.geometry.dispose();
      s.mat.dispose();
    }
    this.sparks = [];
    this.gold = this.endless ? 360 : this.stageConfig.startingGold;
    this.coreHp = this.stageConfig.maxCoreHp;
    this.waveIndex = 0;
    this.waveActive = false;
    this.waveElapsed = 0;
    this.waveClock.clear();
    this.paused = false;
    this.speed = 1;
    this.beaconRemaining = 0;
    this.beaconCooldown = 0;
    this.runStars = 0;
    this.kills = 0;
    this.coreHitFlash = 0;
    this.selectedSocketId = null;
    this.hideRangePreview();
    this.waveRouteVisual.hide();
    this.syncFlankWarningVisual();
    this.syncActiveLanesVisual();
  }
  selectStage(stageId, enterPreview = true) {
    this.audio.play("ui");
    this.endless = false;
    this.resetSimulationState();
    if (this.stageId !== stageId) {
      this.world.dispose();
      this.stageId = stageId;
      this.stageConfig = STAGES[stageId];
      this.world = this.buildWorldForStage(stageId);
      this.world.setLowFx(this.lowFx);
      this.gold = this.stageConfig.startingGold;
      this.coreHp = this.stageConfig.maxCoreHp;
      this.onStageChanged(this.stageConfig);
    }
    this.syncFlankWarningVisual();
    this.syncActiveLanesVisual();
    this.screen = enterPreview ? "preview" : "title";
    this.hudDirty = true;
    this.pushHud(true);
  }
  startEndless() {
    this.audio.unlock();
    this.selectStage("snow_bastion", false);
    this.endless = true;
    this.gold = 360;
    this.screen = "preview";
    this.hudDirty = true;
    this.pushHud(true);
  }
  startGame() {
    this.audio.unlock();
    this.audio.play("ui");
    if (this.screen === "title") {
      this.screen = "preview";
      this.hudDirty = true;
      this.pushHud(true);
    }
  }
  restart() {
    this.audio.unlock();
    this.audio.play("ui");
    this.resetSimulationState();
    this.screen = "preview";
    this.hudDirty = true;
    this.pushHud(true);
  }
  deploy() {
    if (this.screen !== "preview") return;
    this.audio.unlock();
    this.audio.play("ui");
    this.screen = "playing";
    this.waveClock.prepare(FIRST_WAVE_SECONDS);
    this.showUpcomingApproaches();
    this.pushHud(true);
  }
  returnToTitle() {
    if (this.screen !== "preview") return;
    this.endless = false;
    this.gold = this.stageConfig.startingGold;
    this.screen = "title";
    this.pushHud(true);
  }
  togglePause() {
    if (this.screen !== "playing") return;
    this.audio.unlock();
    this.audio.play("ui");
    this.paused = !this.paused;
    this.hudDirty = true;
    this.pushHud(true);
  }
  toggleSpeed() {
    this.audio.unlock();
    this.audio.play("ui");
    this.speed = nextBattleSpeed(this.speed);
    this.hudDirty = true;
    this.pushHud(true);
  }
  selectSocket(socketId) {
    if (this.screen !== "playing") return;
    this.selectedSocketId = socketId;
    if (socketId === null) {
      this.hideRangePreview();
    } else {
      const built = this.towers.get(socketId);
      if (built) {
        const tierSpec = this.getTowerTier(built);
        const nextSpec = built.level < 3 ? TOWERS[built.towerId].tiers[built.level] : void 0;
        this.showRangePreview(
          socketId,
          tierSpec.range,
          built.evolution ? `#${EVOLUTIONS[built.evolution].color.toString(16)}` : TOWERS[built.towerId].accentColor,
          nextSpec?.range,
          built.towerId,
          true
        );
      } else {
        this.showRangePreview(socketId, TOWERS.arrow.tiers[0].range, TOWERS.arrow.accentColor, void 0, "arrow", true);
      }
    }
    this.hudDirty = true;
    this.pushHud(true);
  }
  previewTowerRange(socketId, towerId) {
    const spec = TOWERS[towerId];
    const isSelected = this.selectedSocketId === socketId;
    this.showRangePreview(socketId, spec.tiers[0].range, spec.accentColor, void 0, towerId, isSelected);
  }
  showRangePreview(socketId, radius, colorHex, upgradeRadius, towerId = "arrow", showSelectedRing = false) {
    const sock = this.stageConfig.sockets[socketId];
    const sockVisual = this.world.sockets[socketId];
    if (!sock || !sockVisual) return;
    this.rangeGroup.position.set(sock.x, sockVisual.rangePreviewY, sock.z);
    this.rangeFill.scale.setScalar(radius);
    for (const [id, grp] of Object.entries(this.rangeShapes)) {
      grp.visible = id === towerId;
      if (grp.visible) {
        grp.scale.setScalar(radius);
      }
    }
    const col = new THREE8.Color(colorHex);
    this.rangeFillMat.color.copy(col);
    this.rangeOutlineMat.color.copy(col);
    if (upgradeRadius && upgradeRadius > radius) {
      this.upgradeOutline.visible = true;
      this.upgradeOutline.scale.setScalar(upgradeRadius);
    } else {
      this.upgradeOutline.visible = false;
    }
    this.rangeGroup.visible = true;
    if (showSelectedRing || this.selectedSocketId === socketId) {
      this.selectedRingGroup.position.set(sock.x, sockVisual.rangePreviewY + 0.015, sock.z);
      const built = this.towers.get(socketId);
      const selCol = built ? new THREE8.Color(TOWERS[built.towerId].accentColor) : col;
      this.selectedRingMat.color.copy(selCol);
      this.selectedRingGroup.visible = true;
    } else {
      this.selectedRingGroup.visible = false;
    }
  }
  hideRangePreview() {
    this.rangeGroup.visible = false;
    this.selectedRingGroup.visible = false;
  }
  getBuildPrice(towerId) {
    const moreBells = towerId === "bell" ? bellSurcharge([...this.towers.values()].filter((t) => t.towerId === "bell").length) : 0;
    return TOWERS[towerId].tiers[0].cost + moreBells;
  }
  setTargetMode(socketId, mode) {
    const t = this.towers.get(socketId);
    if (this.screen !== "playing" || !t || t.towerId === "bell" || (mode === "auto" ? t.towerId !== "solar" && t.towerId !== "arcane" : !TARGET_MODES.includes(mode))) return false;
    t.targetMode = mode;
    this.pushHud(true);
    return true;
  }
  towerRateScale(t) {
    const bell = t.towerId !== "bell" && t.bellBuffTimer > 0 ? t.bellBuffPct : 0;
    const beacon = t.towerId !== "bell" && this.beaconRemaining > 0 ? BEACON_RATE : 0;
    return (t.chillTimer > 0 ? 0.75 : 1) * (1 + Math.max(bell, beacon));
  }
  getTowerStats(t) {
    const spec = this.getTowerTier(t);
    const attacksPerSecond = this.towerRateScale(t) / spec.cooldown;
    return { dps: spec.damage * attacksPerSecond, attacksPerSecond, damage: t.damageDone.value };
  }
  callWaveEarly() {
    if (this.waveClock.remaining <= 0 || this.screen !== "playing" || this.paused || this.menuPaused || this.waveActive) return false;
    const reward = earlyWaveGold(this.waveClock.remaining);
    const before = this.gold;
    this.gold += reward;
    if (this.startWave()) return true;
    this.gold = before;
    return false;
  }
  lightBeacon() {
    if (this.screen !== "playing" || !this.waveActive || this.paused || this.menuPaused || this.beaconCooldown > 0) return false;
    this.beaconRemaining = BEACON_SECONDS;
    this.beaconCooldown = BEACON_COOLDOWN;
    this.audio.unlock();
    this.audio.play("bell");
    const p = this.stageConfig.corePos;
    this.spawnPulseRing(p.x, p.y + 0.18, p.z, 12, 16759668, 1.1, 0.8);
    this.pushHud(true);
    return true;
  }
  getTowerAt(socketId) {
    return this.towers.get(socketId);
  }
  buildTower(socketId, towerId) {
    if (this.screen !== "playing") return false;
    if (this.towers.has(socketId)) return false;
    const sock = this.world.sockets[socketId];
    if (!sock) return false;
    const spec = TOWERS[towerId];
    const tier1 = spec.tiers[0];
    const price = this.getBuildPrice(towerId);
    if (this.gold < price) return false;
    this.audio.unlock();
    this.gold -= price;
    const model = this.spawnTowerModel(socketId, towerId, 1, tier1.cost);
    this.spawnBuildBurst(sock.root.position, spec.accentColor);
    this.audio.play("build");
    this.showRangePreview(
      socketId,
      tier1.range,
      spec.accentColor,
      spec.tiers[1].range,
      towerId,
      this.selectedSocketId === socketId
    );
    this.hudDirty = true;
    this.pushHud(true);
    return Boolean(model);
  }
  upgradeTower(socketId) {
    if (this.screen !== "playing") return false;
    const existing = this.towers.get(socketId);
    if (!existing || existing.level >= 3) return false;
    const nextLevel = existing.level + 1;
    const spec = TOWERS[existing.towerId];
    const nextTier = spec.tiers[nextLevel - 1];
    if (this.gold < nextTier.cost) return false;
    this.audio.unlock();
    this.gold -= nextTier.cost;
    const totalInvested = existing.investedGold + nextTier.cost;
    const prevBuffTimer = existing.bellBuffTimer;
    const prevBuffPct = existing.bellBuffPct;
    const sock = this.world.sockets[socketId];
    sock.root.remove(existing.model);
    const upgraded = this.spawnTowerModel(socketId, existing.towerId, nextLevel, totalInvested);
    upgraded.targetMode = existing.targetMode;
    upgraded.damageDone = existing.damageDone;
    if (upgraded.towerId !== "bell") {
      upgraded.bellBuffTimer = prevBuffTimer;
      upgraded.bellBuffPct = prevBuffPct;
    }
    this.spawnBuildBurst(sock.root.position, spec.accentColor);
    this.audio.play("build");
    const afterNext = nextLevel < 3 ? spec.tiers[nextLevel] : void 0;
    this.showRangePreview(
      socketId,
      nextTier.range,
      spec.accentColor,
      afterNext?.range,
      existing.towerId,
      this.selectedSocketId === socketId
    );
    this.hudDirty = true;
    this.pushHud(true);
    return true;
  }
  getTowerTier(tower) {
    return tower.evolutionStats ?? TOWERS[tower.towerId].tiers[tower.level - 1];
  }
  evolveTower(socketId, id) {
    const existing = this.towers.get(socketId);
    const entry = Object.prototype.hasOwnProperty.call(EVOLUTIONS, id) ? EVOLUTIONS[id] : void 0;
    if (this.screen !== "playing" || !existing || existing.level !== 3 || existing.evolution || !entry || entry.tower !== existing.towerId || this.gold < entry.cost) return false;
    this.gold -= entry.cost;
    existing.investedGold += entry.cost;
    existing.evolution = id;
    existing.evolutionStats = { ...TOWERS[existing.towerId].tiers[2], ...entry.stats };
    const mark = new THREE8.Group();
    const mat = new THREE8.MeshBasicMaterial({ color: entry.color, toneMapped: false });
    const band = new THREE8.Mesh(new THREE8.TorusGeometry(0.81, 0.04, 6, 32), mat);
    band.rotation.x = Math.PI * 0.5;
    mark.add(band);
    const split = Object.values(EVOLUTIONS).filter((option) => option.tower === existing.towerId);
    const tips = id === "icebind" ? 4 : id === "brittle" ? 5 : id === split[0].id ? 2 : 3;
    for (let i = 0; i < tips; i++) {
      const jewel = new THREE8.Mesh(new THREE8.OctahedronGeometry(0.115), mat);
      jewel.position.set(Math.cos(i * 2 * Math.PI / tips) * 0.81, 0.04, Math.sin(i * 2 * Math.PI / tips) * 0.81);
      mark.add(jewel);
    }
    mark.position.y = existing.towerId === "arrow" ? 2.33 : 1.94;
    existing.model.add(mark);
    existing.evolutionMark = mark;
    this.audio.unlock();
    this.audio.play("build");
    this.spawnBuildBurst(this.world.sockets[socketId].root.position, "#" + entry.color.toString(16));
    this.showRangePreview(
      socketId,
      existing.evolutionStats.range,
      "#" + entry.color.toString(16),
      void 0,
      existing.towerId,
      this.selectedSocketId === socketId
    );
    this.hudDirty = true;
    this.pushHud(true);
    return true;
  }
  removeTowerEvolution(tower) {
    if (!tower.evolutionMark) return;
    const materials = /* @__PURE__ */ new Set();
    tower.evolutionMark.traverse((obj) => {
      if (obj instanceof THREE8.Mesh) {
        obj.geometry.dispose();
        materials.add(obj.material);
      }
    });
    materials.forEach((material2) => material2.dispose());
    tower.model.remove(tower.evolutionMark);
    tower.evolutionMark = void 0;
  }
  sellTower(socketId) {
    if (this.screen !== "playing") return false;
    const existing = this.towers.get(socketId);
    if (!existing) return false;
    this.audio.unlock();
    this.removeTowerEvolution(existing);
    const refund = Math.round(existing.investedGold * SELL_REFUND_RATE);
    this.gold += refund;
    const sock = this.world.sockets[socketId];
    sock.root.remove(existing.model);
    sock.towerGroup = null;
    sock.runeRing.visible = true;
    this.towers.delete(socketId);
    this.audio.play("sell");
    if (this.selectedSocketId === socketId) {
      this.selectedSocketId = null;
      this.hideRangePreview();
    }
    this.hudDirty = true;
    this.pushHud(true);
    return true;
  }
  spawnTowerModel(socketId, towerId, level, investedGold) {
    const sock = this.world.sockets[socketId];
    const key2 = `tower_${towerId}_${level}`;
    const model = makeCampaignTower(towerId, level) ?? instantiateModel(this.assets, key2, 1);
    model.position.y = sock.towerMountY;
    sock.root.add(model);
    sock.towerGroup = model;
    sock.runeRing.visible = false;
    const turretPivot = model.getObjectByName("TurretPivot") ?? null;
    const frostCore = model.getObjectByName("FrostCore") ?? null;
    const frostRing = model.getObjectByName("FrostRing") ?? null;
    const frostRing2 = model.getObjectByName("FrostRing2") ?? null;
    const thunderOrb = model.getObjectByName("ThunderOrb") ?? null;
    const thunderRing = model.getObjectByName("ThunderRing") ?? null;
    const bladeRotor = model.getObjectByName("BladeRotor") ?? null;
    const bladeRotor2 = model.getObjectByName("BladeRotor2") ?? null;
    const bellPivot = model.getObjectByName("BellPivot") ?? null;
    const strikerPivot = model.getObjectByName("StrikerPivot") ?? null;
    const sideGears = [];
    model.traverse((o) => {
      if (o.name.startsWith("side_gear_")) {
        sideGears.push(o);
      }
    });
    let bellBuffRing = null;
    if (towerId !== "bell") {
      bellBuffRing = new THREE8.Mesh(
        new THREE8.RingGeometry(0.72, 0.86, 28),
        new THREE8.MeshBasicMaterial({
          color: 16498468,
          transparent: true,
          opacity: 0.72,
          side: THREE8.DoubleSide,
          depthWrite: false
        })
      );
      bellBuffRing.rotation.x = -Math.PI / 2;
      bellBuffRing.position.y = 0.04;
      bellBuffRing.visible = false;
      model.add(bellBuffRing);
    }
    const built = {
      socketId,
      towerId,
      level,
      investedGold,
      model,
      turretPivot,
      frostCore,
      frostCoreBaseY: frostCore ? frostCore.position.y : 0,
      frostRing,
      frostRing2,
      thunderOrb,
      thunderOrbBaseY: thunderOrb ? thunderOrb.position.y : 0,
      thunderRing,
      bladeRotor,
      bladeRotor2,
      sideGears,
      bladeSurgeTimer: 0,
      bellPivot,
      strikerPivot,
      bellSwingTimer: 0,
      bellBuffTimer: 0,
      bellBuffPct: 0,
      bellBuffRing,
      cooldownTimer: towerId === "bell" ? 0.2 : 0.15,
      chillTimer: 0,
      campaignRotor: model.getObjectByName("CampaignRotor") ?? null,
      aimYaw: 0,
      targetMode: towerId === "solar" || towerId === "arcane" ? "auto" : "front",
      damageDone: { value: 0 }
    };
    this.towers.set(socketId, built);
    return built;
  }
  startWave() {
    if (this.screen !== "playing" || this.paused || this.menuPaused) return false;
    const waves = this.stageConfig.waves;
    if (this.waveActive || !this.endless && this.waveIndex >= waves.length) return false;
    this.audio.unlock();
    this.audio.play("wave");
    const waveDef = this.currentWave();
    this.pendingSpawns = [];
    this.waveElapsed = 0;
    let cursor = 0;
    for (const grp of waveDef.groups) {
      let t = grp.startAt !== void 0 ? grp.startAt : cursor + grp.delayBefore;
      for (let i = 0; i < grp.count; i++) {
        this.pendingSpawns.push({
          role: grp.role,
          hpMult: grp.hpMult,
          lane: grp.lane ?? 0,
          spawnAt: t
        });
        t += grp.interval;
      }
      if (grp.startAt === void 0) {
        cursor = t;
      }
    }
    this.pendingSpawns.sort((a, b) => a.spawnAt - b.spawnAt);
    this.waveActive = true;
    this.waveRouteVisual.hide();
    this.waveClock.clear();
    this.syncFlankWarningVisual();
    this.syncActiveLanesVisual();
    this.hudDirty = true;
    this.pushHud(true);
    return true;
  }
  step(rawDt) {
    const dtVisual = Math.min(rawDt, 0.05);
    this.elapsed += dtVisual;
    this.world.update(dtVisual, this.elapsed);
    this.waveRouteVisual.update(this.elapsed, this.lowFx || this.reduceMotion.matches);
    if (this.selectedRingGroup.visible) {
      this.selectedRingPips.rotation.y = this.elapsed * 0.9;
      const pulse = 1 + Math.sin(this.elapsed * 4.2) * 0.04;
      this.selectedRingInner.scale.setScalar(pulse);
    }
    if (this.coreHitFlash > 0) {
      this.coreHitFlash = Math.max(0, this.coreHitFlash - dtVisual * 2.5);
      this.world.corePointLight.color.setHex(this.coreHitFlash > 0.1 ? 16731469 : 16756034);
    }
    for (const e of this.enemies) {
      e.hpBarGroup.quaternion.copy(this.camera.quaternion);
    }
    if (this.screen !== "playing" || this.paused || this.menuPaused || document.hidden) {
      this.updateAmbientTowerIdles(dtVisual);
      return;
    }
    if (!this.waveActive && this.waveClock.advance(rawDt)) this.startWave();
    const simDt = dtVisual * this.speed;
    const subSteps = this.speed;
    const stepDt = simDt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      this.stepSimulation(stepDt);
      if (this.screen !== "playing") break;
    }
    this.updateVfx(simDt);
    this.pushHud(false);
  }
  updateAmbientTowerIdles(dt) {
    for (const t of this.towers.values()) {
      if (t.campaignRotor && t.towerId !== "mortar" && t.towerId !== "solar") t.campaignRotor.rotation.y += dt * (t.towerId === "wind" ? 4.8 : 1.1);
      if (t.frostCore) {
        t.frostCore.position.y = t.frostCoreBaseY + Math.sin(this.elapsed * 2.5 + t.socketId) * 0.08;
        t.frostCore.rotation.y += dt * 0.8;
      }
      if (t.frostRing) t.frostRing.rotation.z += dt * 1.1;
      if (t.frostRing2) t.frostRing2.rotation.z -= dt * 1.4;
      if (t.thunderOrb) {
        t.thunderOrb.position.y = t.thunderOrbBaseY + Math.sin(this.elapsed * 3.4 + t.socketId) * 0.07;
        t.thunderOrb.rotation.y += dt * 1.8;
      }
      if (t.thunderRing) t.thunderRing.rotation.z += dt * 1.6;
      if (t.bladeSurgeTimer > 0) {
        t.bladeSurgeTimer = Math.max(0, t.bladeSurgeTimer - dt);
      }
      const bladeSpin = t.bladeSurgeTimer > 0 ? 11.5 : 2.8;
      if (t.bladeRotor) t.bladeRotor.rotation.y += dt * bladeSpin;
      if (t.bladeRotor2) t.bladeRotor2.rotation.y -= dt * (bladeSpin * 1.25);
      for (const gear of t.sideGears) {
        gear.rotation.z += dt * (bladeSpin * 0.9);
      }
      if (t.bellSwingTimer > 0) {
        t.bellSwingTimer = Math.max(0, t.bellSwingTimer - dt);
        const u = 1 - t.bellSwingTimer;
        if (t.strikerPivot) {
          if (u < 0.22) {
            t.strikerPivot.rotation.x = Math.sin(u / 0.22 * Math.PI) * 0.42;
          } else {
            const r = (u - 0.22) / 0.78;
            t.strikerPivot.rotation.x = -Math.sin(r * Math.PI) * 0.14 * (1 - r);
          }
        }
        if (t.bellPivot) {
          const bellFade = Math.max(0, 1 - u);
          t.bellPivot.rotation.x = Math.sin(u * Math.PI * 4.5) * 0.11 * bellFade;
        }
      } else {
        if (t.strikerPivot) t.strikerPivot.rotation.x = 0;
        if (t.bellPivot) t.bellPivot.rotation.x = Math.sin(this.elapsed * 1.3 + t.socketId) * 0.025;
      }
      if (t.bellBuffRing) {
        t.bellBuffRing.visible = t.bellBuffTimer > 0;
        if (t.bellBuffRing.visible) {
          t.bellBuffRing.rotation.z += dt * 1.4;
        }
      }
    }
  }
  stepSimulation(dt) {
    if (this.waveActive) {
      this.beaconRemaining = Math.max(0, this.beaconRemaining - dt);
      this.beaconCooldown = Math.max(0, this.beaconCooldown - dt);
      this.waveElapsed += dt;
      while (this.pendingSpawns.length > 0 && this.pendingSpawns[0].spawnAt <= this.waveElapsed) {
        const next = this.pendingSpawns.shift();
        this.spawnEnemy(next.role, next.hpMult, next.lane);
      }
    }
    this.stepMortarShots(dt);
    const drummers = this.enemies.filter((e) => e.role === "war_drum");
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.slowTimer <= 0) e.slowPct = 0;
      if (e.frostVulnTimer > 0) {
        e.frostVulnTimer = Math.max(0, e.frostVulnTimer - dt);
        if (e.frostVulnTimer === 0) e.frostVulnPct = 0;
      }
      if (e.armorBreakTimer > 0) e.armorBreakTimer = Math.max(0, e.armorBreakTimer - dt);
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
      e.silenceTimer = Math.max(0, e.silenceTimer - dt);
      e.chargeTimer = Math.max(0, e.chargeTimer - dt);
      if (this.stepCampaignEnemy(e, dt)) continue;
      let speedMult = e.stunTimer > 0 ? 0 : 1 - (e.slowTimer > 0 ? e.slowPct : 0);
      const pacedByDrum = drummers.some((d) => d !== e && d.hp > 0 && d.silenceTimer <= 0 && d.pos.distanceToSquared(e.pos) < 13.7);
      speedMult *= Math.max(e.chargeTimer > 0 ? 1.3 : 1, pacedByDrum ? 1.22 : 1);
      if (e.role === "vanguard" && e.silenceTimer <= 0) speedMult *= 1 + Math.min(0.28, e.progress * 0.56);
      if (e.role === "boss") {
        speedMult *= this.updateBossPhase(e, dt);
      } else if (e.role === "mirror_shield") {
        this.updateMirrorShieldPhase(e, dt);
      } else if (e.role === "mist_beast") {
        speedMult *= this.updateMistBeastSprint(e, dt);
      }
      const spec = ENEMIES[e.role];
      e.moveSpeed = spec.speed * speedMult;
      const worldMove = e.moveSpeed * dt;
      const laneLen = this.world.getPathLength(e.lane);
      e.progress += worldMove / Math.max(0.01, laneLen);
      if (e.progress >= 1) {
        this.coreHp = Math.max(0, this.coreHp - spec.coreDamage);
        this.coreHitFlash = 1;
        this.audio.play("coreHit");
        this.scene.remove(e.model);
        this.enemies.splice(i, 1);
        this.hudDirty = true;
        if (this.coreHp <= 0) {
          this.screen = "gameover";
          this.waveActive = false;
          this.audio.play("defeatGame");
          this.pushHud(true);
          return;
        }
        continue;
      }
      this.world.samplePath(e.progress, e.lane, this.tmpVec, this.tmpTan);
      if (e.role === "mist_beast") {
        const dot = THREE8.MathUtils.clamp(
          e.prevTan.x * this.tmpTan.x + e.prevTan.z * this.tmpTan.z,
          -1,
          1
        );
        const turnDelta = Math.acos(dot);
        if (e.sprintState === "normal" && e.turnCooldown <= 0) {
          e.accumTurnAngle = Math.max(0, e.accumTurnAngle - dt * 0.12) + turnDelta;
          if (e.accumTurnAngle >= 0.34) {
            e.sprintState = "telegraph";
            e.sprintTimer = 0.55;
            e.accumTurnAngle = 0;
            this.audio.play("sprint");
            this.spawnPulseRing(this.tmpVec.x, this.tmpVec.y + 0.16, this.tmpVec.z, 1.5, 8246268, 0.48, 0.72);
          }
        }
        e.prevTan.copy(this.tmpTan);
      }
      e.pos.copy(this.tmpVec);
      e.tan.copy(this.tmpTan);
      e.model.position.copy(e.pos);
      if (e.role === "glider") {
        const flap = Math.sin(this.elapsed * 8.4 + e.id);
        e.model.position.y += 0.72 + flap * 0.15;
        if (e.leftWing) e.leftWing.rotation.z = flap * 0.25;
        if (e.rightWing) e.rightWing.rotation.z = -flap * 0.25;
      }
      if (e.underground) e.model.position.y -= 0.64;
      const yaw = Math.atan2(e.tan.x, e.tan.z);
      e.model.rotation.y = yaw;
      e.walkPhase += dt * (spec.speed * speedMult * 3.4);
      const stride = Math.sin(e.walkPhase);
      if (e.role === "mist_beast") {
        const gPhase = e.walkPhase * (e.sprintState === "sprint" ? 1.45 : 1.15);
        if (e.sprintState === "telegraph") {
          if (e.frontLeftLeg) e.frontLeftLeg.rotation.x = -0.45;
          if (e.frontRightLeg) e.frontRightLeg.rotation.x = -0.45;
          if (e.backLeftLeg) e.backLeftLeg.rotation.x = 0.58;
          if (e.backRightLeg) e.backRightLeg.rotation.x = 0.58;
          if (e.torso) {
            e.torso.position.y = 0.27;
            e.torso.rotation.x = 0.26;
            e.torso.scale.set(1.06, 0.92, 0.92);
          }
          if (e.headPivot) e.headPivot.rotation.x = 0.28;
          if (e.tailPivot) e.tailPivot.rotation.set(0.32, Math.sin(this.elapsed * 14 + e.id) * 0.18, 0);
        } else if (e.sprintState === "sprint") {
          const fSwing = Math.sin(gPhase) * 0.92;
          const fAlt = Math.sin(gPhase + 0.42) * 0.92;
          if (e.frontLeftLeg) e.frontLeftLeg.rotation.x = fSwing;
          if (e.frontRightLeg) e.frontRightLeg.rotation.x = fAlt;
          if (e.backLeftLeg) e.backLeftLeg.rotation.x = -fSwing;
          if (e.backRightLeg) e.backRightLeg.rotation.x = -fAlt;
          if (e.torso) {
            e.torso.position.y = 0.42 + Math.abs(Math.sin(gPhase)) * 0.08;
            e.torso.rotation.x = -0.14 * Math.cos(gPhase);
            e.torso.scale.set(0.96, 0.98, 1.14);
          }
          if (e.headPivot) e.headPivot.rotation.x = -0.08;
          if (e.tailPivot) e.tailPivot.rotation.set(-0.32, Math.sin(this.elapsed * 8 + e.id) * 0.16, 0);
        } else {
          if (e.frontLeftLeg) e.frontLeftLeg.rotation.x = Math.sin(gPhase) * 0.72;
          if (e.backRightLeg) e.backRightLeg.rotation.x = Math.sin(gPhase + 0.35) * 0.72;
          if (e.frontRightLeg) e.frontRightLeg.rotation.x = Math.sin(gPhase + Math.PI) * 0.72;
          if (e.backLeftLeg) e.backLeftLeg.rotation.x = Math.sin(gPhase + Math.PI + 0.35) * 0.72;
          if (e.torso) {
            e.torso.position.y = 0.42 + Math.abs(Math.sin(gPhase)) * 0.05;
            e.torso.rotation.x = 0;
            e.torso.scale.set(1, 1, 1);
          }
          if (e.headPivot) e.headPivot.rotation.x = 0;
          if (e.tailPivot) e.tailPivot.rotation.set(0, Math.sin(this.elapsed * 5 + e.id) * 0.24, 0);
        }
        if (e.beastSprintRing) {
          const showTell = e.sprintState !== "normal";
          e.beastSprintRing.visible = showTell;
          if (showTell) {
            const mat = e.beastSprintRing.material;
            if (e.sprintState === "telegraph") {
              mat.color.setHex(6809849);
              mat.opacity = 0.85;
              const s = 0.92 + Math.sin(this.elapsed * 18) * 0.14;
              e.beastSprintRing.scale.set(s, s, 1);
            } else {
              mat.color.setHex(12248829);
              mat.opacity = 0.78;
              e.beastSprintRing.scale.set(0.95, 1.38, 1);
            }
            e.beastSprintRing.rotation.z += dt * 4.5;
          }
        }
      } else if (e.role === "scout") {
        if (e.leftLeg) e.leftLeg.rotation.x = stride * 0.68;
        if (e.rightLeg) e.rightLeg.rotation.x = -stride * 0.68;
        if (e.leftArm) e.leftArm.rotation.x = -stride * 0.58;
        if (e.rightArm) e.rightArm.rotation.x = stride * 0.58;
        if (e.torso) {
          e.torso.position.y = 0.48 + Math.abs(stride) * 0.055;
          e.torso.rotation.x = 0.16;
        }
        if (e.capePivot) {
          e.capePivot.rotation.x = 0.12 + Math.abs(stride) * 0.12;
        }
        if (e.pennantPivot) {
          e.pennantPivot.rotation.y = Math.sin(this.elapsed * 9.5 + e.id) * 0.28;
          e.pennantPivot.rotation.z = Math.cos(this.elapsed * 7.2 + e.id) * 0.12;
        }
      } else if (e.role === "boss") {
        const isStaggered = e.bossPhase === "vulnerable";
        const isTelegraph = e.bossPhase === "telegraph";
        const isShield = e.bossPhase === "shield";
        if (e.leftLeg) e.leftLeg.rotation.x = stride * (isStaggered ? 0.24 : 0.45) - (isStaggered ? 0.22 : 0);
        if (e.rightLeg) e.rightLeg.rotation.x = -stride * (isStaggered ? 0.24 : 0.45) + (isStaggered ? 0.18 : 0);
        if (e.torso) {
          if (isStaggered) {
            e.torso.position.y = 0.58 + Math.abs(stride) * 0.02;
            e.torso.rotation.x = 0.38;
            e.torso.rotation.z = Math.sin(this.elapsed * 7.5) * 0.13;
          } else if (isTelegraph) {
            e.torso.position.y = 0.74;
            e.torso.rotation.x = -0.14;
            e.torso.rotation.z = Math.sin(this.elapsed * 16) * 0.04;
          } else {
            e.torso.position.y = 0.72 + Math.abs(stride) * 0.04;
            e.torso.rotation.x = 0;
            e.torso.rotation.z = 0;
          }
        }
        if (e.leftArm) {
          if (isStaggered) {
            e.leftArm.rotation.set(0.25, -0.58, -0.55);
          } else if (isShield) {
            e.leftArm.rotation.set(-0.25, 0.48, 0.12);
          } else if (isTelegraph) {
            e.leftArm.rotation.set(-0.18, 0.55, 0.2);
          } else {
            e.leftArm.rotation.set(-stride * 0.22, 0, 0);
          }
        }
        if (e.plumePivot) {
          if (isStaggered) {
            e.plumePivot.rotation.x = 0.38 + Math.sin(this.elapsed * 8) * 0.12;
            e.plumePivot.rotation.z = Math.sin(this.elapsed * 7.5) * 0.14;
          } else if (isTelegraph) {
            e.plumePivot.rotation.x = -0.22 + Math.sin(this.elapsed * 12) * 0.14;
            e.plumePivot.rotation.z = Math.cos(this.elapsed * 9) * 0.1;
          } else {
            e.plumePivot.rotation.x = Math.sin(this.elapsed * 4.2 + e.walkPhase * 0.5) * 0.14;
            e.plumePivot.rotation.z = Math.cos(this.elapsed * 3.1) * 0.08;
          }
        }
        if (e.weaponPivot) {
          if (isTelegraph) {
            e.weaponPivot.rotation.x = -0.95 + Math.sin(this.elapsed * 14) * 0.14;
            e.weaponPivot.rotation.z = 0;
          } else if (isStaggered) {
            e.weaponPivot.rotation.x = 0.72;
            e.weaponPivot.rotation.z = 0.22;
          } else if (isShield) {
            e.weaponPivot.rotation.x = -0.25;
            e.weaponPivot.rotation.z = 0;
          } else {
            e.weaponPivot.rotation.x = Math.sin(e.walkPhase) * 0.28;
            e.weaponPivot.rotation.z = 0;
          }
        }
      } else {
        if (e.leftLeg) e.leftLeg.rotation.x = stride * 0.45;
        if (e.rightLeg) e.rightLeg.rotation.x = -stride * 0.45;
        if (e.rightArm) e.rightArm.rotation.x = -stride * 0.35;
        if (e.torso) {
          e.torso.position.y = (e.role === "swarm" ? 0.22 : 0.48) + Math.abs(stride) * 0.04;
          if (e.role === "mirror_shield") {
            e.torso.rotation.x = e.shieldAnimAngle * 0.22;
            e.torso.rotation.y = e.shieldAnimAngle * 0.24;
          }
        }
      }
      if (e.shieldPivot) {
        const targetAngle = e.shieldState === "open" ? 1 : 0;
        e.shieldAnimAngle += (targetAngle - e.shieldAnimAngle) * Math.min(1, dt * 10.5);
        e.shieldPivot.rotation.y = -e.shieldAnimAngle * 1.38;
        e.shieldPivot.rotation.z = e.shieldAnimAngle * 0.68;
        e.shieldPivot.rotation.x = e.shieldAnimAngle * 0.45;
        e.shieldPivot.position.y = e.shieldPivotBaseY - e.shieldAnimAngle * 0.16;
      }
      if (e.shieldOpenRing) {
        e.shieldOpenRing.visible = e.role === "mirror_shield" && e.shieldState === "open";
        if (e.shieldOpenRing.visible) {
          e.shieldOpenRing.rotation.z -= dt * 3;
          const pulse = 1 + Math.sin(this.elapsed * 10) * 0.1;
          e.shieldOpenRing.scale.setScalar(pulse);
        }
      }
      if (e.bossShieldMesh) {
        e.bossShieldMesh.rotation.y += dt * 1.9;
      }
      if (e.bossAuraMesh) {
        e.bossAuraMesh.rotation.y -= dt * 2.2;
      }
      e.armorBreakRing.visible = e.armorBreakTimer > 0;
      if (e.armorBreakRing.visible) {
        e.armorBreakRing.rotation.z += dt * 2.2;
      }
      const hpRatio = Math.max(0, e.hp / e.maxHp);
      e.hpFill.scale.x = Math.max(1e-3, hpRatio);
      e.hpFill.position.x = -(1 - hpRatio) * 0.55;
      if (e.poisonTimer > 0 && e.role !== "boss") {
        e.hpFillMat.color.setHex(10741301);
      } else if (e.role === "boss" && e.bossPhase === "shield") {
        e.hpFillMat.color.setHex(3718648);
      } else if (e.role === "boss" && e.bossPhase === "vulnerable") {
        e.hpFillMat.color.setHex(16498468);
      } else if (e.armorBreakTimer > 0) {
        e.hpFillMat.color.setHex(16486972);
      } else if (e.role === "mirror_shield" && e.shieldState === "open") {
        e.hpFillMat.color.setHex(16498468);
      } else if (e.role === "mirror_shield" && e.shieldState === "braced") {
        e.hpFillMat.color.setHex(14870768);
      } else if (e.slowTimer > 0) {
        e.hpFillMat.color.setHex(6809849);
      } else {
        e.hpFillMat.color.setHex(16281969);
      }
    }
    this.updateAmbientTowerIdles(dt);
    const sockets = this.stageConfig.sockets;
    for (const t of this.towers.values()) {
      if (t.chillTimer > 0) t.chillTimer = Math.max(0, t.chillTimer - dt);
      if (t.bellBuffTimer > 0) {
        t.bellBuffTimer = Math.max(0, t.bellBuffTimer - dt);
        if (t.bellBuffTimer <= 0) t.bellBuffPct = 0;
      }
      t.cooldownTimer -= dt * this.towerRateScale(t);
      const sock = sockets[t.socketId];
      const sockVisual = this.world.sockets[t.socketId];
      if (!sock || !sockVisual) continue;
      const spec = this.getTowerTier(t);
      if (t.towerId === "arrow") {
        const target = this.findBestTarget(sock.x, sock.z, spec.range, t);
        if (target && t.turretPivot) {
          const desiredYaw = Math.atan2(target.pos.x - sock.x, target.pos.z - sock.z);
          t.aimYaw = desiredYaw;
          t.turretPivot.rotation.y = desiredYaw;
        }
        if (target && t.cooldownTimer <= 0) {
          t.cooldownTimer = spec.cooldown;
          this.fireArrow(sock, sockVisual.deckY, target, spec, t);
          if (t.evolution === "volley") {
            const bonus = this.findTargetsInRange(sock.x, sock.z, spec.range).filter((e) => e !== target && !e.underground).sort((a, b) => this.compareEnemies(a, b, t.targetMode)).slice(0, 2);
            for (const foe2 of bonus) this.fireArrow(sock, sockVisual.deckY, foe2, spec, t, true);
          }
        }
      } else if (t.towerId === "frost") {
        if (t.cooldownTimer <= 0) {
          const targets = this.findTargetsInRange(sock.x, sock.z, spec.range);
          if (targets.length > 0) {
            t.cooldownTimer = spec.cooldown;
            this.fireFrostPulse(sock, sockVisual.rangePreviewY, targets, spec, t);
          }
        }
      } else if (t.towerId === "thunder") {
        if (t.cooldownTimer <= 0) {
          const primary = this.findBestTarget(sock.x, sock.z, spec.range, t);
          if (primary) {
            t.cooldownTimer = spec.cooldown;
            this.fireThunderChain(sock, sockVisual.deckY, primary, spec, t);
          }
        }
      } else if (t.towerId === "blade") {
        if (t.cooldownTimer <= 0) {
          const targets = this.findTargetsInRange(sock.x, sock.z, spec.range);
          if (targets.length > 0) {
            t.cooldownTimer = spec.cooldown;
            t.bladeSurgeTimer = 0.28;
            this.fireBladeSlash(sock, sockVisual.rangePreviewY, targets, spec, t);
          }
        }
      } else if (t.towerId === "bell") {
        if (t.cooldownTimer <= 0) {
          const allies = this.findBuffableTowersInRange(sock.x, sock.z, spec.range);
          if (allies.length > 0 || this.waveActive) {
            t.cooldownTimer = spec.cooldown;
            t.bellSwingTimer = 1;
            this.fireBellChime(sock, sockVisual.rangePreviewY, allies, spec);
          }
        }
      } else if (t.cooldownTimer <= 0 && this.fireCampaignTower(t, sock, sockVisual.deckY, spec)) {
        t.cooldownTimer = spec.cooldown;
      }
    }
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const proj = this.arrows[i];
      const target = this.enemies.find((e) => e.id === proj.targetId);
      if (target) {
        proj.lastTargetPos.copy(target.pos).add(new THREE8.Vector3(0, 0.55, 0));
      }
      const delta = new THREE8.Vector3().subVectors(proj.lastTargetPos, proj.pos);
      const dist = delta.length();
      const stepDist = proj.speed * dt;
      if (dist <= stepDist + 0.15) {
        if (target) {
          this.applyDamage(target, proj.damage, "arrow", proj.armorBreak, proj.armorBreakDuration, proj.credit);
        }
        this.spawnImpactSparks(proj.lastTargetPos, 16569165, 4);
        this.scene.remove(proj.mesh);
        this.arrows.splice(i, 1);
      } else {
        delta.normalize();
        proj.pos.addScaledVector(delta, stepDist);
        proj.mesh.position.copy(proj.pos);
        proj.mesh.lookAt(proj.lastTargetPos);
      }
    }
    const waves = this.stageConfig.waves;
    if (this.waveActive && this.pendingSpawns.length === 0 && this.enemies.length === 0) {
      this.waveActive = false;
      this.beaconRemaining = 0;
      const clearedDef = this.currentWave();
      if (clearedDef.clearBonus > 0) {
        this.gold += clearedDef.clearBonus;
      }
      this.waveIndex++;
      if (this.endless && this.waveIndex > this.endlessBest) {
        this.endlessBest = this.waveIndex;
        storeEndlessBest(this.endlessBest);
      }
      this.syncFlankWarningVisual();
      this.syncActiveLanesVisual();
      if (!this.endless && this.waveIndex >= waves.length) {
        this.screen = "victory";
        this.runStars = assessStars(this.coreHp, this.stageConfig.maxCoreHp);
        if (this.runStars > (this.stageStars[this.stageId] ?? 0)) {
          this.stageStars = { ...this.stageStars, [this.stageId]: this.runStars };
          storeStageStars(this.stageStars);
        }
        this.completedStages = {
          ...this.completedStages,
          [this.stageId]: true
        };
        this.onVictory(this.stageId);
        this.audio.play("victory");
      } else {
        this.waveClock.prepare(INTERMISSION_SECONDS);
        this.showUpcomingApproaches();
        this.audio.play("build");
      }
      this.hudDirty = true;
      this.pushHud(true);
    }
  }
  updateMirrorShieldPhase(e, dt) {
    e.shieldTimer -= dt;
    if (e.shieldTimer <= 0) {
      if (e.shieldState === "braced") {
        e.shieldState = "open";
        e.shieldTimer = 1.65;
        this.spawnPulseRing(e.pos.x, e.pos.y + 0.16, e.pos.z, 1.35, 16498468, 0.42, 0.78);
      } else {
        e.shieldState = "braced";
        e.shieldTimer = 3.1;
      }
    }
  }
  updateMistBeastSprint(e, dt) {
    if (e.turnCooldown > 0) {
      e.turnCooldown = Math.max(0, e.turnCooldown - dt);
    }
    if (e.sprintState === "telegraph") {
      e.sprintTimer -= dt;
      if (e.sprintTimer <= 0) {
        e.sprintState = "sprint";
        e.sprintTimer = 1.15;
        this.spawnImpactSparks(e.pos.clone().add(new THREE8.Vector3(0, 0.35, 0)), 12248829, 6);
      }
      return 0.6;
    }
    if (e.sprintState === "sprint") {
      e.sprintTimer -= dt;
      if (e.sprintTimer <= 0) {
        e.sprintState = "normal";
        e.turnCooldown = 3.8;
      }
      return 1.85;
    }
    return 1;
  }
  updateBossPhase(boss, dt) {
    boss.bossPhaseTimer -= dt;
    const ability = this.stageConfig.bossAbility;
    const tint = this.stageConfig.bossAccent ?? (this.stageId === "plum_pass" ? 16478597 : 3718648);
    if (boss.bossPhaseTimer <= 0) {
      if (boss.bossPhase === "march") {
        boss.bossPhase = "telegraph";
        boss.bossPhaseTimer = ability ? 1.95 : 1.4;
        this.spawnPulseRing(boss.pos.x, boss.pos.y + 0.15, boss.pos.z, ability === "haste" ? 5.5 : 3.5, tint, boss.bossPhaseTimer, 0.84);
      } else if (boss.bossPhase === "telegraph") {
        boss.bossPhase = "shield";
        boss.bossPhaseTimer = ability ? 2.25 : 2.5;
        if (boss.bossShieldMesh) boss.bossShieldMesh.visible = true;
        this.audio.play("frost");
        if (ability === "swarm" && boss.silenceTimer <= 0 && boss.bossSummons < 2 && boss.progress < 0.84) {
          boss.bossSummons++;
          for (let n = 1; n <= 3; n++) this.spawnEnemy("swarm", 1.13, boss.lane, Math.max(0, boss.progress - n * 0.025));
          this.spawnPulseRing(boss.pos.x, boss.pos.y + 0.12, boss.pos.z, 3.1, tint, 0.6);
        }
      } else if (boss.bossPhase === "shield") {
        const radius = ability === "haste" ? 6.4 : 5.8;
        this.spawnPulseRing(boss.pos.x, boss.pos.y + 0.18, boss.pos.z, radius, tint, 0.65);
        if ((!ability || ability === "armor") && boss.armorBreakTimer <= 0) {
          for (const t of this.towers.values()) {
            const s = this.stageConfig.sockets[t.socketId];
            if (s && (s.x - boss.pos.x) ** 2 + (s.z - boss.pos.z) ** 2 <= radius ** 2) t.chillTimer = ability ? 2.2 : 1.5;
          }
        }
        if (ability === "haste" && boss.silenceTimer <= 0) {
          boss.chargeTimer = 2.55;
          for (const e of this.findTargetsInRange(boss.pos.x, boss.pos.z, radius)) if (e !== boss) e.chargeTimer = Math.max(e.chargeTimer, 2.55);
        }
        boss.bossPhase = "vulnerable";
        boss.bossPhaseTimer = ability ? 3 : 2.6;
        if (boss.bossShieldMesh) boss.bossShieldMesh.visible = false;
        if (boss.bossAuraMesh) boss.bossAuraMesh.visible = true;
      } else {
        boss.bossPhase = "march";
        boss.bossPhaseTimer = ability ? 4.1 : 3.6;
        if (boss.bossAuraMesh) boss.bossAuraMesh.visible = false;
      }
      this.hudDirty = true;
    }
    if (boss.bossPhase === "telegraph") return 0.35;
    if (boss.bossPhase === "vulnerable") return ability === "haste" && boss.chargeTimer > 0 ? 0.98 : 0.55;
    return 1;
  }
  spawnEnemy(role, hpMult, lane, progress = 0) {
    const spec = ENEMIES[role];
    const scale = role === "boss" ? this.stageId === "plum_pass" ? 1.24 : 1.38 : role === "mirror_shield" ? 1.06 : role === "shield" ? 1.05 : role === "mist_beast" ? 1.04 : role === "swarm" ? 0.78 : 0.96;
    const modelKey = role === "boss" && this.stageId === "plum_pass" ? "enemy_gate_warden" : `enemy_${role}`;
    const model = (role === "boss" && this.stageConfig.bossAbility ? makeCampaignBoss(this.stageConfig.bossAbility, this.stageConfig.bossAccent) : makeCampaignEnemy(role)) ?? instantiateModel(this.assets, modelKey, scale);
    this.world.samplePath(progress, lane, this.tmpVec, this.tmpTan);
    model.position.copy(this.tmpVec);
    this.scene.add(model);
    const hpBarGroup = new THREE8.Group();
    const barY = role === "boss" ? 3.2 : role === "shield" || role === "mirror_shield" ? 1.98 : role === "mist_beast" ? 1.35 : role === "swarm" ? 1.05 : 1.65;
    hpBarGroup.position.set(0, barY, 0);
    model.add(hpBarGroup);
    const barW = role === "boss" ? 2.2 : 1.1;
    const bg = new THREE8.Mesh(
      new THREE8.PlaneGeometry(barW + 0.08, 0.16),
      new THREE8.MeshBasicMaterial({ color: 988970, transparent: true, opacity: 0.85, side: THREE8.DoubleSide })
    );
    hpBarGroup.add(bg);
    const hpFillMat = new THREE8.MeshBasicMaterial({ color: 16281969, side: THREE8.DoubleSide });
    const hpFill = new THREE8.Mesh(new THREE8.PlaneGeometry(barW, 0.1), hpFillMat);
    hpFill.position.z = 0.01;
    hpBarGroup.add(hpFill);
    if (role !== "boss" && role !== "shield" && role !== "mirror_shield") {
      hpBarGroup.visible = false;
    }
    const armorBreakRing = new THREE8.Mesh(
      new THREE8.RingGeometry(0.46, 0.62, 16),
      new THREE8.MeshBasicMaterial({
        color: 16486972,
        transparent: true,
        opacity: 0.85,
        side: THREE8.DoubleSide,
        depthWrite: false
      })
    );
    armorBreakRing.rotation.x = -Math.PI / 2;
    armorBreakRing.position.y = 0.07;
    armorBreakRing.visible = false;
    model.add(armorBreakRing);
    let shieldOpenRing = null;
    if (role === "mirror_shield") {
      shieldOpenRing = new THREE8.Mesh(
        new THREE8.RingGeometry(0.58, 0.78, 8),
        new THREE8.MeshBasicMaterial({
          color: 16498468,
          transparent: true,
          opacity: 0.88,
          side: THREE8.DoubleSide,
          depthWrite: false
        })
      );
      shieldOpenRing.rotation.x = -Math.PI / 2;
      shieldOpenRing.position.y = 0.09;
      shieldOpenRing.visible = false;
      model.add(shieldOpenRing);
    }
    let beastSprintRing = null;
    if (role === "mist_beast") {
      beastSprintRing = new THREE8.Mesh(
        new THREE8.RingGeometry(0.52, 0.74, 6),
        new THREE8.MeshBasicMaterial({
          color: 6809849,
          transparent: true,
          opacity: 0.82,
          side: THREE8.DoubleSide,
          depthWrite: false
        })
      );
      beastSprintRing.rotation.x = -Math.PI / 2;
      beastSprintRing.position.y = 0.08;
      beastSprintRing.visible = false;
      model.add(beastSprintRing);
    }
    let bossShieldMesh = null;
    let bossAuraMesh = null;
    if (role === "boss") {
      const wardCol = this.stageConfig.bossAccent ?? (this.stageId === "plum_pass" ? 16478597 : 3718648);
      bossShieldMesh = new THREE8.Mesh(
        new THREE8.IcosahedronGeometry(1.75, 1),
        new THREE8.MeshBasicMaterial({
          color: wardCol,
          wireframe: true,
          transparent: true,
          opacity: 0.65
        })
      );
      bossShieldMesh.position.y = 1.3;
      bossShieldMesh.visible = false;
      model.add(bossShieldMesh);
      bossAuraMesh = new THREE8.Mesh(
        new THREE8.RingGeometry(1.35, 1.75, 24),
        new THREE8.MeshBasicMaterial({
          color: 16498468,
          transparent: true,
          opacity: 0.78,
          side: THREE8.DoubleSide
        })
      );
      bossAuraMesh.rotation.x = -Math.PI / 2;
      bossAuraMesh.position.y = 0.12;
      bossAuraMesh.visible = false;
      model.add(bossAuraMesh);
    }
    const shieldPivot = role === "mirror_shield" ? model.getObjectByName("ShieldPivot") ?? null : null;
    const maxHp = Math.round(spec.baseHp * hpMult);
    this.enemies.push({
      id: this.nextEnemyId++,
      role,
      lane,
      hp: maxHp,
      maxHp,
      progress,
      pos: this.tmpVec.clone(),
      tan: this.tmpTan.clone(),
      prevTan: this.tmpTan.clone(),
      accumTurnAngle: 0,
      model,
      torso: model.getObjectByName("Torso") ?? null,
      leftLeg: model.getObjectByName("LeftLeg") ?? null,
      rightLeg: model.getObjectByName("RightLeg") ?? null,
      leftArm: model.getObjectByName("LeftArm") ?? null,
      rightArm: model.getObjectByName("RightArm") ?? null,
      capePivot: role === "scout" ? model.getObjectByName("CapePivot") ?? null : null,
      pennantPivot: role === "scout" ? model.getObjectByName("PennantPivot") ?? null : null,
      hpBarGroup,
      hpFill,
      hpFillMat,
      armorBreakRing,
      slowTimer: 0,
      slowPct: 0,
      frostVulnTimer: 0,
      frostVulnPct: 0,
      armorBreakTimer: 0,
      armorBreakPct: 0,
      stunTimer: 0,
      hitFlashTimer: 0,
      shieldPivot,
      shieldPivotBaseY: shieldPivot ? shieldPivot.position.y : 0.34,
      shieldOpenRing,
      shieldState: "braced",
      shieldTimer: 2.6 + Math.random() * 0.6,
      shieldAnimAngle: 0,
      headPivot: model.getObjectByName("HeadPivot") ?? null,
      tailPivot: role === "mist_beast" ? model.getObjectByName("TailPivot") ?? null : null,
      frontLeftLeg: role === "mist_beast" ? model.getObjectByName("FrontLeftLeg") ?? null : null,
      frontRightLeg: role === "mist_beast" ? model.getObjectByName("FrontRightLeg") ?? null : null,
      backLeftLeg: role === "mist_beast" ? model.getObjectByName("BackLeftLeg") ?? null : null,
      backRightLeg: role === "mist_beast" ? model.getObjectByName("BackRightLeg") ?? null : null,
      beastSprintRing,
      sprintState: "normal",
      sprintTimer: 0,
      turnCooldown: 0.4,
      plumePivot: role === "boss" ? model.getObjectByName("PlumePivot") ?? null : null,
      weaponPivot: role === "boss" ? model.getObjectByName("WeaponPivot") ?? null : null,
      bossPhase: "march",
      bossPhaseTimer: 3.5,
      moveSpeed: spec.speed,
      bossShieldMesh,
      bossAuraMesh,
      walkPhase: Math.random() * 6,
      specialAge: 0,
      specialPulse: 1.7,
      underground: false,
      silenceTimer: 0,
      poisonTimer: 0,
      poisonTick: 0.5,
      poisonDps: 0,
      chargeTimer: 0,
      bossSummons: 0,
      leftWing: model.getObjectByName("LeftWing") ?? null,
      rightWing: model.getObjectByName("RightWing") ?? null
    });
    this.hudDirty = true;
  }
  stepCampaignEnemy(e, dt) {
    e.specialAge += dt;
    if (e.poisonTimer > 0) {
      e.poisonTimer -= dt;
      e.poisonTick -= dt;
      if (e.poisonTick <= 0) {
        e.poisonTick += 0.5;
        this.applyDamage(e, e.poisonDps * 0.5, "venom", 0, 0, e.poisonCredit);
        if (e.hp <= 0) return true;
      }
      if (e.poisonTimer <= 0) {
        e.poisonDps = 0;
        e.poisonTick = 0.5;
        e.poisonCredit = void 0;
      }
    }
    e.specialPulse -= dt;
    if (e.role === "burrower") {
      const previous = e.underground;
      e.underground = e.silenceTimer <= 0 && e.specialAge % 3.15 >= 1.94 && e.progress < 0.95;
      if (e.underground !== previous) this.spawnPulseRing(e.pos.x, e.pos.y + 0.07, e.pos.z, 0.82, 12164317, 0.33, 0.51);
    }
    if (e.role === "medic" && e.specialPulse <= 0 && e.silenceTimer <= 0) {
      e.specialPulse = 2.6;
      const allies = this.findTargetsInRange(e.pos.x, e.pos.z, 3.25).filter((a) => a !== e && a.role !== "boss" && a.hp < a.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 3);
      for (const ally of allies) {
        const healing = (ally.poisonTimer > 0 ? 0.3 : 1) * Math.min(31, ally.maxHp * 0.22);
        ally.hp = Math.min(ally.maxHp, ally.hp + healing);
        if (!this.lowFx) this.spawnLightningArc(e.pos.clone().add(new THREE8.Vector3(0, 1, 0)), ally.pos.clone().add(new THREE8.Vector3(0, 0.7, 0)), 10285993);
      }
      if (allies.length) this.spawnPulseRing(e.pos.x, e.pos.y + 0.08, e.pos.z, 3.25, 10285993, 0.48, 0.56);
    }
    if (e.role === "war_drum" && e.specialPulse <= 0 && e.silenceTimer <= 0) {
      e.specialPulse = 1.8;
      this.spawnPulseRing(e.pos.x, e.pos.y + 0.08, e.pos.z, 3.7, 16749146, 0.48, 0.62);
    }
    return false;
  }
  removeMortar(s) {
    this.scene.remove(s.mesh);
    s.mesh.geometry.dispose();
    s.mesh.material.dispose();
  }
  stepMortarShots(dt) {
    for (let i = this.mortarShots.length - 1; i >= 0; i--) {
      const s = this.mortarShots[i];
      s.age += dt;
      const t = Math.min(1, s.age / s.flight);
      s.mesh.position.lerpVectors(s.origin, s.destination, t);
      s.mesh.position.y += Math.sin(Math.PI * t) * 2.3;
      if (t < 1) continue;
      const target = s.destination;
      this.spawnPulseRing(target.x, target.y + 0.07, target.z, s.radius, 16752988, 0.41);
      this.spawnImpactSparks(target, 16752988, this.lowFx ? 2 : 8);
      for (const e of this.findTargetsInRange(target.x, target.z, s.radius)) {
        const d = Math.hypot(e.pos.x - target.x, e.pos.z - target.z);
        this.applyDamage(e, s.damage * (1 - 0.25 * d / s.radius), "mortar", 0, 0, s.credit);
      }
      this.removeMortar(s);
      this.mortarShots.splice(i, 1);
    }
  }
  fireCampaignTower(t, sock, baseY, spec) {
    const id = t.towerId;
    const tone = new THREE8.Color(TOWERS[id].accentColor).getHex();
    const origin = new THREE8.Vector3(sock.x, baseY + 1.42, sock.z);
    if (id === "wind") {
      const crowd = this.findTargetsInRange(sock.x, sock.z, spec.range).filter((e) => !e.underground).sort((a, b) => this.compareEnemies(a, b, t.targetMode)).slice(0, spec.targetLimit ?? 4);
      if (!crowd.length) return false;
      this.spawnPulseRing(sock.x, baseY + 0.14, sock.z, spec.range, tone, 0.46);
      for (const enemy of crowd) {
        if (enemy.role !== "boss") enemy.progress = Math.max(0, enemy.progress - (spec.knockback ?? 1) / this.world.getPathLength(enemy.lane));
        if (enemy.role === "boss" && this.stageConfig.bossAbility === "haste") {
          enemy.silenceTimer = Math.max(enemy.silenceTimer, 1.9);
          enemy.chargeTimer = 0;
        }
        enemy.slowTimer = Math.max(enemy.slowTimer, spec.slowDuration ?? 0.8);
        enemy.slowPct = Math.max(enemy.slowPct, spec.slowPct ?? 0.17);
        this.applyDamage(enemy, spec.damage, "wind", 0, 0, t.damageDone);
      }
      this.audio.play("frost");
      return true;
    }
    const target = this.findBestTarget(sock.x, sock.z, spec.range, t);
    if (!target) return false;
    if (t.campaignRotor && (id === "mortar" || id === "solar")) t.campaignRotor.rotation.y = Math.atan2(target.pos.x - sock.x, target.pos.z - sock.z);
    if (id === "mortar") {
      const flight = 0.4 + Math.min(0.25, origin.distanceTo(target.pos) * 0.027);
      const predicted = new THREE8.Vector3(), tangent = new THREE8.Vector3();
      const ahead = Math.min(0.995, target.progress + ENEMIES[target.role].speed * (target.slowTimer > 0 ? 1 - target.slowPct : 1) * flight * 0.85 / this.world.getPathLength(target.lane));
      this.world.samplePath(ahead, target.lane, predicted, tangent);
      const mesh = new THREE8.Mesh(new THREE8.SphereGeometry(0.11, 8, 6), new THREE8.MeshBasicMaterial({ color: tone }));
      mesh.position.copy(origin);
      this.scene.add(mesh);
      this.mortarShots.push({ mesh, origin, destination: predicted, credit: t.damageDone, damage: spec.damage, radius: spec.splashRadius ?? 1.8, age: 0, flight });
      this.audio.play("blade");
      return true;
    }
    if (id === "venom") {
      this.spawnPulseRing(target.pos.x, target.pos.y + 0.12, target.pos.z, spec.splashRadius ?? 1.3, tone, 0.52, 0.68);
      if (!this.lowFx) {
        this.spawnPulseRing(target.pos.x, target.pos.y + 0.38, target.pos.z, (spec.splashRadius ?? 1.3) * 0.82, tone, 0.84, 0.33);
        this.spawnImpactSparks(target.pos.clone().add(new THREE8.Vector3(0, 0.45, 0)), tone, 3);
      }
      for (const enemy of this.findTargetsInRange(target.pos.x, target.pos.z, spec.splashRadius ?? 1.3)) {
        const dps = spec.poisonDps ?? 15;
        if (enemy.poisonTimer <= 0 || dps >= enemy.poisonDps) {
          enemy.poisonCredit = t.damageDone;
          enemy.poisonDps = dps;
          enemy.poisonTimer = Math.max(enemy.poisonTimer, spec.poisonSeconds ?? 3);
        }
        this.applyDamage(enemy, spec.damage, id, 0, 0, t.damageDone);
      }
      this.audio.play("frost");
      return true;
    }
    if (id === "arcane") {
      target.silenceTimer = Math.max(target.silenceTimer, spec.silenceSeconds ?? 2.4);
      target.underground = false;
      target.chargeTimer = 0;
      this.spawnLightningArc(origin, target.pos.clone().add(new THREE8.Vector3(0, 0.75, 0)), tone);
      this.spawnPulseRing(target.pos.x, target.pos.y + 0.1, target.pos.z, 1.14, tone, 0.4, 0.78);
      this.applyDamage(target, spec.damage * (target.role === "burrower" ? 1.26 : 1), id, 0, 0, t.damageDone);
      this.audio.play("thunder");
      return true;
    }
    if (id === "solar") {
      const aim = target.pos.clone().add(new THREE8.Vector3(0, target.role === "glider" ? 1.6 : target.role === "boss" ? 1.5 : 0.81, 0));
      this.spawnSolarBeam(origin, aim, tone);
      if (!this.lowFx) this.spawnImpactSparks(aim, tone, 4);
      this.applyDamage(target, spec.damage * (this.targetScore(target, id) > 1.49 ? spec.eliteMult ?? 1.3 : 1), id, 0, 0, t.damageDone);
      this.audio.play("arrow");
      return true;
    }
    return false;
  }
  compareEnemies(a, b, mode) {
    const profile = (e) => ({
      id: e.id,
      lane: e.lane,
      progress: e.progress,
      hp: e.hp,
      routeLength: this.world.getPathLength(e.lane),
      speed: e.stunTimer > 0 ? 0 : e.moveSpeed,
      shield: e.armorBreakTimer <= 0 && (e.role === "shield" || e.role === "vanguard" || e.role === "mirror_shield" && e.shieldState === "braced" || e.role === "boss" && e.bossPhase === "shield")
    });
    return compareTargets(profile(a), profile(b), mode);
  }
  findBestTarget(tx, tz, range, t) {
    const r2 = range * range;
    let best = null;
    for (const e of this.enemies) {
      const dx = e.pos.x - tx;
      const dz = e.pos.z - tz;
      if (e.hp > 0 && dx * dx + dz * dz <= r2 && (!e.underground || t.towerId === "arcane")) {
        if (!best || (t.targetMode === "auto" ? this.targetScore(e, t.towerId) > this.targetScore(best, t.towerId) : this.compareEnemies(e, best, t.targetMode) < 0)) best = e;
      }
    }
    return best;
  }
  targetScore(e, source) {
    if (source === "solar" && ["boss", "vanguard", "glider", "mirror_shield"].includes(e.role)) return e.progress + 1.5;
    if (source === "arcane" && ["burrower", "war_drum", "medic", "boss"].includes(e.role)) return e.progress + (e.silenceTimer < 0.35 ? 1.6 : 0.7);
    return e.progress;
  }
  findTargetsInRange(tx, tz, range) {
    const r2 = range * range;
    const list = [];
    for (const e of this.enemies) {
      const dx = e.pos.x - tx;
      const dz = e.pos.z - tz;
      if (dx * dx + dz * dz <= r2) list.push(e);
    }
    return list;
  }
  findBuffableTowersInRange(tx, tz, range) {
    const r2 = range * range;
    const sockets = this.stageConfig.sockets;
    const list = [];
    for (const other of this.towers.values()) {
      if (other.towerId === "bell") continue;
      const os = sockets[other.socketId];
      if (!os) continue;
      const dx = os.x - tx;
      const dz = os.z - tz;
      if (dx * dx + dz * dz <= r2) {
        list.push(other);
      }
    }
    return list;
  }
  fireArrow(sock, baseY, target, spec, t, silent = false) {
    if (!silent) this.audio.play("arrow");
    const boltGroup = new THREE8.Group();
    const evolution = t.evolution;
    const color2 = evolution ? EVOLUTIONS[evolution].color : spec.level === 3 ? 6809849 : 16639626;
    let boltMaterial = this.boltMaterials.get(color2);
    if (!boltMaterial) {
      boltMaterial = new THREE8.MeshBasicMaterial({ color: color2 });
      this.boltMaterials.set(color2, boltMaterial);
    }
    const shaft = new THREE8.Mesh(this.boltGeometry, boltMaterial);
    shaft.rotation.x = Math.PI / 2;
    boltGroup.add(shaft);
    const startY = baseY + 1.65 + (spec.level - 1) * 0.25;
    const pos2 = new THREE8.Vector3(sock.x, startY, sock.z);
    boltGroup.position.copy(pos2);
    this.scene.add(boltGroup);
    this.arrows.push({
      mesh: boltGroup,
      pos: pos2,
      targetId: target.id,
      lastTargetPos: target.pos.clone().add(new THREE8.Vector3(0, 0.55, 0)),
      damage: spec.damage,
      armorBreak: spec.armorBreak ?? 0,
      armorBreakDuration: spec.armorBreakDuration ?? 2.2,
      speed: 24,
      fromArrow: true,
      credit: t.damageDone
    });
  }
  fireFrostPulse(sock, pulseY, targets, spec, t) {
    const evolution = t.evolution;
    this.audio.play("frost");
    this.spawnPulseRing(sock.x, pulseY, sock.z, spec.range, evolution ? EVOLUTIONS[evolution].color : 6809849, 0.42);
    const freeze = new Set(evolution === "icebind" ? targets.filter((e) => e.role !== "boss" && !e.underground).sort((a, b) => this.compareEnemies(a, b, t.targetMode)).slice(0, 4) : []);
    for (const e of targets) {
      if (evolution && e.underground) continue;
      if (freeze.has(e)) {
        e.stunTimer = Math.max(0.85, e.stunTimer);
        if (!this.lowFx) this.spawnPulseRing(e.pos.x, e.pos.y + 0.13, e.pos.z, 0.73, 13629183, 0.34, 0.68);
      }
      if (spec.slowPct && spec.slowDuration) {
        if (e.slowTimer <= 0 || spec.slowPct >= e.slowPct) {
          e.slowPct = spec.slowPct;
        }
        e.slowTimer = Math.max(e.slowTimer, spec.slowDuration);
      }
      if (spec.frostVuln) {
        if (e.frostVulnTimer <= 0 || spec.frostVuln >= e.frostVulnPct) {
          const duration = spec.slowDuration ?? 3;
          e.frostVulnTimer = spec.frostVuln === e.frostVulnPct ? Math.max(e.frostVulnTimer, duration) : duration;
          e.frostVulnPct = spec.frostVuln;
        }
      }
      this.applyDamage(e, spec.damage, "frost", 0, 0, t.damageDone);
    }
  }
  fireThunderChain(sock, baseY, primary, spec, t) {
    this.audio.play("thunder");
    const maxHops = spec.chainCount ?? 3;
    const falloff = spec.chainFalloff ?? 0.8;
    const jumpR2 = (spec.chainRadius ?? 3.5) ** 2;
    const hitIds = /* @__PURE__ */ new Set();
    const chain = [primary];
    hitIds.add(primary.id);
    let curr = primary;
    for (let h = 1; h < maxHops; h++) {
      let next = null;
      let bestD2 = jumpR2;
      for (const e of this.enemies) {
        if (hitIds.has(e.id) || e.underground) continue;
        const dx = e.pos.x - curr.pos.x;
        const dz = e.pos.z - curr.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 <= bestD2) {
          bestD2 = d2;
          next = e;
        }
      }
      if (!next) break;
      chain.push(next);
      hitIds.add(next.id);
      curr = next;
    }
    let prevPt = new THREE8.Vector3(sock.x, baseY + 1.9, sock.z);
    let dmg = spec.damage;
    for (const e of chain) {
      const targetPt = new THREE8.Vector3(e.pos.x, e.pos.y + 0.65, e.pos.z);
      this.spawnLightningArc(prevPt, targetPt, spec.level === 3 ? 14739455 : 12891645);
      this.spawnImpactSparks(targetPt, 12891645, 5);
      if (spec.stunDuration && e.role !== "boss") {
        e.stunTimer = Math.max(e.stunTimer, spec.stunDuration);
      }
      this.applyDamage(e, dmg, "thunder", 0, 0, t.damageDone);
      prevPt = targetPt;
      dmg *= falloff;
    }
  }
  fireBladeSlash(sock, pulseY, targets, spec, t) {
    this.audio.play("blade");
    this.spawnPulseRing(sock.x, pulseY + 0.35, sock.z, spec.range, 16486972, 0.28, 0.72);
    const breakPct = spec.armorBreak ?? 0.25;
    const breakDur = spec.armorBreakDuration ?? 3.4;
    for (const e of targets) {
      this.spawnImpactSparks(e.pos.clone().add(new THREE8.Vector3(0, 0.5, 0)), 16486972, 3);
      this.applyDamage(e, spec.damage, "blade", breakPct, breakDur, t.damageDone);
    }
  }
  fireBellChime(sock, pulseY, allies, spec) {
    this.audio.play("bell");
    this.spawnPulseRing(sock.x, pulseY + 0.08, sock.z, spec.range, 16498468, 0.72, 0.54);
    const buffPct = spec.buffRatePct ?? 0.15;
    const buffDur = spec.buffDuration ?? 3.2;
    for (const other of allies) {
      if (other.towerId === "bell") continue;
      if (other.bellBuffTimer > 0 && buffPct < other.bellBuffPct) continue;
      other.bellBuffTimer = other.bellBuffPct === buffPct ? Math.max(other.bellBuffTimer, buffDur) : buffDur;
      other.bellBuffPct = buffPct;
    }
  }
  applyDamage(enemy, rawDmg, source, armorBreak, armorBreakDuration, credit) {
    if (enemy.hp <= 0 || enemy.underground && !["arcane", "mortar", "venom"].includes(source)) return;
    if (armorBreak > 0) {
      enemy.armorBreakPct = Math.max(enemy.armorBreakPct, armorBreak);
      enemy.armorBreakTimer = Math.max(enemy.armorBreakTimer, armorBreakDuration > 0 ? armorBreakDuration : 3.2);
    }
    const spec = ENEMIES[enemy.role];
    let mult = 1;
    if (enemy.role === "mirror_shield") {
      const shieldBlocking = enemy.shieldState === "braced" && enemy.armorBreakTimer <= 0;
      if (shieldBlocking) {
        if (source === "arrow") mult *= spec.arrowMult;
        else if (source === "thunder") mult *= spec.thunderMult;
        else if (source === "frost") mult *= 0.85;
        else if (source === "blade") mult *= spec.bladeMult;
      } else {
        if (source === "arrow") mult *= 1.15;
        else if (source === "thunder") mult *= 1.2;
        else if (source === "blade") mult *= 1.25;
      }
    } else {
      if (source === "arrow") mult *= spec.arrowMult;
      if (source === "thunder") mult *= spec.thunderMult;
      if (source === "blade") mult *= spec.bladeMult;
    }
    if (enemy.frostVulnTimer > 0) mult *= 1 + enemy.frostVulnPct;
    if (enemy.armorBreakTimer > 0) mult *= 1 + enemy.armorBreakPct;
    if (enemy.role === "glider") {
      if (source === "mortar") mult *= 0.33;
      if (source === "wind") mult *= 1.65;
    }
    if (enemy.role === "vanguard" && source === "solar") mult *= 1.22;
    if (enemy.role === "boss") {
      const bossAbility = this.stageConfig.bossAbility;
      if (enemy.bossPhase === "shield") {
        const counter = bossAbility === "armor" && (source === "solar" || enemy.armorBreakTimer > 0) || bossAbility === "swarm" && (source === "arcane" || enemy.silenceTimer > 0) || bossAbility === "haste" && (source === "wind" || enemy.silenceTimer > 0);
        mult *= counter ? 0.83 : bossAbility ? 0.55 : 0.35;
      } else if (enemy.bossPhase === "vulnerable") mult *= bossAbility ? 1.68 : 1.5;
    }
    const damage = rawDmg * mult;
    if (credit) credit.value += Math.max(0, Math.min(enemy.hp, damage));
    enemy.hp -= damage;
    enemy.hpBarGroup.visible = true;
    enemy.hitFlashTimer = 0.12;
    if (enemy.hp <= 0) {
      this.gold += spec.gold;
      this.kills += 1;
      this.audio.play("defeat");
      this.spawnImpactSparks(enemy.pos.clone().add(new THREE8.Vector3(0, 0.6, 0)), 6809849, 8);
      this.scene.remove(enemy.model);
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) this.enemies.splice(idx, 1);
      if (enemy.role === "splitter" && enemy.silenceTimer <= 0) {
        this.spawnEnemy("swarm", 0.84, enemy.lane, Math.max(0, enemy.progress - 0.018));
        this.spawnEnemy("swarm", 0.84, enemy.lane, Math.max(0, enemy.progress - 0.043));
      }
      this.hudDirty = true;
    } else if (source === "arrow") {
      this.audio.play("hit");
    }
  }
  spawnBuildBurst(origin, colorHex) {
    const col = new THREE8.Color(colorHex).getHex();
    this.spawnPulseRing(origin.x, origin.y + 0.35, origin.z, 1.85, col, 0.38);
    if (!this.lowFx) {
      this.spawnImpactSparks(new THREE8.Vector3(origin.x, origin.y + 0.7, origin.z), col, 10);
    }
  }
  spawnPulseRing(x, y, z, maxRadius, colorHex, duration, peakOpacity = 0.85) {
    const mat = new THREE8.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: peakOpacity,
      side: THREE8.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE8.Mesh(new THREE8.RingGeometry(0.84, 1, 40), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.25);
    this.scene.add(mesh);
    this.pulseVfx.push({
      mesh,
      mat,
      age: 0,
      maxAge: duration,
      startScale: 0.25,
      endScale: maxRadius,
      peakOpacity
    });
  }
  spawnLightningArc(a, b, colorHex) {
    const pts = [];
    const segs = this.lowFx ? 3 : 6;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = new THREE8.Vector3().lerpVectors(a, b, t);
      if (i > 0 && i < segs) {
        p.x += (Math.random() - 0.5) * 0.45;
        p.y += (Math.random() - 0.5) * 0.35 + 0.15;
        p.z += (Math.random() - 0.5) * 0.45;
      }
      pts.push(p);
    }
    const geo = new THREE8.BufferGeometry().setFromPoints(pts);
    const mat = new THREE8.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
    const line = new THREE8.Line(geo, mat);
    this.scene.add(line);
    this.lightningVfx.push({ line, mat, age: 0, maxAge: 0.18 });
  }
  spawnSolarBeam(start, end, color2) {
    const ray = end.clone().sub(start), len = ray.length();
    if (len < 0.1) return;
    const geo = new THREE8.CylinderGeometry(0.034, 0.045, len, 6, 1, true);
    const outer = new THREE8.CylinderGeometry(0.095, 0.11, len, 6, 1, true);
    const core = new THREE8.Mesh(geo, new THREE8.MeshBasicMaterial({ color: 16773075, transparent: true, opacity: 0.94, depthWrite: false }));
    const halo = new THREE8.Mesh(outer, new THREE8.MeshBasicMaterial({ color: color2, transparent: true, opacity: 0.64, blending: THREE8.AdditiveBlending, depthWrite: false }));
    for (const mesh of [core, halo]) {
      mesh.position.copy(start).addScaledVector(ray, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE8.Vector3(0, 1, 0), ray.clone().normalize());
      this.scene.add(mesh);
    }
    this.campaignBeams.push({ core, halo, age: 0 });
  }
  removeBeam(v) {
    for (const mesh of [v.core, v.halo]) {
      this.scene.remove(mesh);
      mesh.material.dispose();
      mesh.geometry.dispose();
    }
  }
  spawnImpactSparks(origin, colorHex, count) {
    if (this.lowFx) return;
    for (let i = 0; i < count; i++) {
      const mat = new THREE8.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
      const mesh = new THREE8.Mesh(new THREE8.BoxGeometry(0.09, 0.09, 0.09), mat);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        mat,
        vel: new THREE8.Vector3(
          (Math.random() - 0.5) * 4.5,
          1.6 + Math.random() * 2.8,
          (Math.random() - 0.5) * 4.5
        ),
        age: 0,
        maxAge: 0.32 + Math.random() * 0.14
      });
    }
  }
  updateVfx(dt) {
    for (let i = this.campaignBeams.length - 1; i >= 0; i--) {
      const beam = this.campaignBeams[i];
      beam.age += dt;
      const rest = Math.max(0, 1 - beam.age / 0.22);
      beam.core.material.opacity = 0.95 * rest;
      beam.halo.material.opacity = 0.64 * rest;
      if (!rest) {
        this.removeBeam(beam);
        this.campaignBeams.splice(i, 1);
      }
    }
    for (let i = this.pulseVfx.length - 1; i >= 0; i--) {
      const v = this.pulseVfx[i];
      v.age += dt;
      const u = Math.min(1, v.age / v.maxAge);
      v.mesh.scale.setScalar(v.startScale + (v.endScale - v.startScale) * u);
      v.mat.opacity = v.peakOpacity * (1 - u);
      if (v.age >= v.maxAge) {
        this.scene.remove(v.mesh);
        v.mesh.geometry.dispose();
        v.mat.dispose();
        this.pulseVfx.splice(i, 1);
      }
    }
    for (let i = this.lightningVfx.length - 1; i >= 0; i--) {
      const l = this.lightningVfx[i];
      l.age += dt;
      l.mat.opacity = 1 - Math.min(1, l.age / l.maxAge);
      if (l.age >= l.maxAge) {
        this.scene.remove(l.line);
        l.line.geometry.dispose();
        l.mat.dispose();
        this.lightningVfx.splice(i, 1);
      }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      s.vel.y -= 9.5 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mat.opacity = 1 - Math.min(1, s.age / s.maxAge);
      if (s.age >= s.maxAge) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mat.dispose();
        this.sparks.splice(i, 1);
      }
    }
  }
  getHudSnapshot() {
    const waves = this.stageConfig.waves;
    const waveDef = this.currentWave();
    const bossEnemy = this.enemies.find((e) => e.role === "boss") ?? null;
    return {
      stageId: this.stageId,
      stageTitle: this.stageConfig.title,
      endless: this.endless,
      endlessBest: this.endlessBest,
      wavesDefended: this.waveIndex,
      completedStages: { ...this.completedStages },
      stageStars: this.stageStars,
      runStars: this.runStars,
      beaconCooldown: this.beaconCooldown,
      beaconRemaining: this.beaconRemaining,
      callBonus: earlyWaveGold(this.waveClock.remaining),
      screen: this.screen,
      gold: this.gold,
      coreHp: this.coreHp,
      maxCoreHp: this.stageConfig.maxCoreHp,
      wave: this.endless || this.waveActive ? this.waveIndex + 1 : this.screen === "gameover" ? this.waveIndex + 1 : Math.min(this.waveIndex + 1, waves.length),
      totalWaves: waves.length,
      waveActive: this.waveActive,
      prepRemaining: this.waveClock.remaining,
      prepDuration: this.waveClock.duration,
      wavePreview: waveDef.previewText,
      wavePreviewEn: waveDef.previewEn,
      waveLaneBadges: waveDef.laneBadges ?? [],
      waveCounterTower: waveDef.counterTower,
      waveCounterLabel: waveDef.counterLabel,
      paused: this.paused,
      speed: this.speed,
      lowFx: this.lowFx,
      kills: this.kills,
      selectedSocketId: this.selectedSocketId,
      boss: bossEnemy ? {
        active: true,
        name: this.stageConfig.bossName ?? ENEMIES.boss.name,
        hp: Math.max(0, Math.ceil(bossEnemy.hp)),
        maxHp: bossEnemy.maxHp,
        phase: bossEnemy.bossPhase,
        ability: this.stageConfig.bossAbility
      } : null
    };
  }
  getEnemyCount() {
    return this.enemies.length;
  }
  getTowerCount() {
    return this.towers.size;
  }
  getTowersInfo() {
    return Array.from(this.towers.values()).map((t) => ({
      socketId: t.socketId,
      evolution: t.evolution,
      towerId: t.towerId,
      level: t.level,
      bellBuffTimer: Number(t.bellBuffTimer.toFixed(3)),
      bellBuffPct: t.bellBuffPct,
      targetMode: t.targetMode,
      damageDone: t.damageDone.value
    }));
  }
  getEnemiesInfo() {
    return this.enemies.map((e) => ({
      id: e.id,
      role: e.role,
      lane: e.lane,
      hp: Math.round(e.hp * 10) / 10,
      maxHp: e.maxHp,
      armorBreakTimer: Number(e.armorBreakTimer.toFixed(3)),
      armorBreakPct: e.armorBreakPct,
      slowTimer: Number(e.slowTimer.toFixed(3)),
      stunTimer: Number(e.stunTimer.toFixed(3)),
      frostMarkPct: e.frostVulnTimer > 0 ? e.frostVulnPct : 0,
      shieldState: e.role === "mirror_shield" ? e.shieldState : "none",
      sprintState: e.role === "mist_beast" ? e.sprintState : "none",
      silenced: e.silenceTimer > 0,
      underground: e.underground,
      poisoned: e.poisonTimer > 0,
      bossPhase: e.role === "boss" ? e.bossPhase : void 0
    }));
  }
  pushHud(force) {
    const now = performance.now();
    if (!force && !this.hudDirty && now - this.lastHudPush < 120) return;
    this.hudDirty = false;
    this.lastHudPush = now;
    this.onHudChange(this.getHudSnapshot());
  }
};

// src/hud.ts
import * as THREE9 from "three";
var LANE_PICTOGRAMS = {
  main: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 13L7 4L10 9L12 6L14 13H2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  north: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 13V3M8 3L4.5 6.5M8 3L11.5 6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  south: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3V13M8 13L4.5 9.5M8 13L11.5 9.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  east: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 12H7V8H11V4H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  west: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.5L14.2 13.5H1.8L8 2.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 6.5V9.5M8 11.4V11.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  dual: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 4H8L11 8M2 12H8L11 8M11 8H14.5M12.5 5.8L14.7 8L12.5 10.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
var TOWER_PICTOGRAMS = {
  arrow: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 13L13 3M13 3H8.5M13 3V7.5" stroke="#fcd34d" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  frost: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2V14M2 8H14M4 4L12 12M12 4L4 12" stroke="#67e8f9" stroke-width="1.4" stroke-linecap="round"/></svg>',
  thunder: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9.5 1.8L4 9H8.2L6.5 14.2L12 7H7.8L9.5 1.8Z" stroke="#c4b5fd" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  blade: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="2.2" stroke="#fb923c" stroke-width="1.4"/><path d="M8 2C10.5 2 12 3.5 11.2 5.6M14 8C14 10.5 12.5 12 10.4 11.2M8 14C5.5 14 4 12.5 4.8 10.4M2 8C2 5.5 3.5 4 5.6 4.8" stroke="#fb923c" stroke-width="1.4" stroke-linecap="round"/></svg>',
  bell: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 11V7.2C4.5 5 6 3.5 8 3.5C10 3.5 11.5 5 11.5 7.2V11L13 12.5H3L4.5 11Z" stroke="#fbbf24" stroke-width="1.4" stroke-linejoin="round"/><circle cx="8" cy="13.8" r="0.9" fill="#fbbf24"/></svg>',
  mortar: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><path d="M2 13h12M5 11l5-6 3 2-4 5M10 3l2-1 2 1" stroke="#ff9c58" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  venom: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><path d="M8 2C7 4 4 7 4 10a4 4 0 008 0c0-3-3-6-4-8Z" stroke="#a9ef72" stroke-width="1.5"/><path d="M6 10c0 1 1 2 2 2" stroke="#a9ef72" stroke-width="1.2" stroke-linecap="round"/></svg>',
  solar: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="3.2" stroke="#ffe5a0" stroke-width="1.5"/><path d="M8 1v2M8 13v2M1 8h2m10 0h2M3 3l1 1m8 8 1 1m0-10-1 1M4 12l-1 1" stroke="#ffe5a0" stroke-width="1.4" stroke-linecap="round"/></svg>',
  wind: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><path d="M2 6h8c3 0 3-4 0-4M1 9h12c2.5 0 2.5 4 0 4M3 12h5c2 0 2 3 0 3" stroke="#93f3f2" stroke-width="1.5" stroke-linecap="round"/></svg>',
  arcane: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><path d="m8 1 6 7-6 7-6-7 6-7Zm0 4v6M5 8h6" stroke="#dcb0ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
var STAGE_TERRAIN = {
  snow_bastion: "\u5C71\u57CE",
  mirror_lake: "\u51B0\u6E56",
  plum_pass: "\u96D9\u8DEF\u95DC\u9698",
  jade_bamboo: "\u7AF9\u8C37",
  iron_forge: "\u7194\u7210\u5CFD\u9053",
  cloud_temple: "\u6D6E\u5D16\u9053\u89C0",
  salt_marsh: "\u9E7D\u6FA4\u6C34\u5BE8",
  sunken_ruins: "\u5730\u5E95\u53E4\u9675",
  scarlet_city: "\u7687\u57CE\u8857\u5DF7",
  storm_citadel: "\u5929\u53F0\u7D55\u58C1"
};
var BOSS_ABILITY_LABELS = {
  armor: { march: "\u9435\u9663\u884C\u8ECD", telegraph: "\u9435\u9707\u9810\u8B66 \xB7 \u65CB\u5203\u7834\u7532\u53EF\u963B\u622A", shield: "\u9435\u9663\u8B77\u7532 \xB7 \u7528\u66DC\u967D\uFF0F\u7834\u7532", vulnerable: "\u9435\u7532\u7834\u88C2 \xB7 \u6613\u50B7 +68%" },
  swarm: { march: "\u53EC\u9B42\u884C\u8ECD", telegraph: "\u62DB\u9B42\u9810\u8B66 \xB7 \u7528\u93AE\u9B42\u5C01\u5492", shield: "\u53EC\u7FA4\u8B77\u5492 \xB7 \u93AE\u9B42\u53EF\u7A7F\u900F", vulnerable: "\u6CD5\u9663\u4E2D\u65B7 \xB7 \u6613\u50B7 +68%" },
  haste: { march: "\u98A8\u96F7\u884C\u8ECD", telegraph: "\u5954\u96F7\u9810\u8B66 \xB7 \u7528\u5FA1\u98A8\u524A\u5F31", shield: "\u98A8\u96F7\u5C4F\u969C \xB7 \u5FA1\u98A8\u6291\u5236\u885D\u92D2", vulnerable: "\u96F7\u9663\u5D29\u89E3 \xB7 \u6613\u50B7 +68%" }
};
var BOSS_PHASE_LABELS = {
  march: { text: "\u5BD2\u971C\u884C\u8ECD", cls: "" },
  telegraph: { text: "\u84C4\u529B\u7D50\u76FE\u9810\u8B66\uFF01", cls: "telegraph" },
  shield: { text: "\u5BD2\u971C\u8B77\u76FE\uFF08\u6E1B\u50B7\uFF09", cls: "" },
  vulnerable: { text: "\u6838\u5FC3\u7834\u9632\uFF08\u6613\u50B7 +50%\uFF09", cls: "vulnerable" }
};
function formatTierStatsLine(towerId, tier) {
  if (towerId === "bell") {
    const pct = Math.round((tier.buffRatePct ?? 0.15) * 100);
    const dur = (tier.buffDuration ?? 3.2).toFixed(1);
    return `${tr("\u9F13\u821E\u7BC4\u570D", "Buff radius")} ${tier.range} \u2022 ${tr("\u653B\u901F", "Attack speed")} +${pct}% \u2022 ${tr("\u6301\u7E8C", "Duration")} ${dur}s / ${tr("\u9593\u9694", "Cooldown")} ${tier.cooldown.toFixed(1)}s ${tr("\uFF08\u4E0D\u758A\u52A0\uFF09", "(does not stack)")}`;
  }
  if (towerId === "blade") {
    const brk = Math.round((tier.armorBreak ?? 0.25) * 100);
    return `${tr("\u50B7\u5BB3", "Damage")} ${tier.damage} \u2022 ${tr("\u9593\u9694", "Cooldown")} ${tier.cooldown.toFixed(2)}s \u2022 ${tr("\u5C04\u7A0B", "Range")} ${tier.range} \u2022 ${tr("\u7834\u7532", "Armor break")} +${brk}%`;
  }
  if (towerId === "frost" && tier.slowPct) {
    const slow = Math.round(tier.slowPct * 100);
    return `${tr("\u50B7\u5BB3", "Damage")} ${tier.damage} \u2022 ${tr("\u9593\u9694", "Cooldown")} ${tier.cooldown.toFixed(2)}s \u2022 ${tr("\u5C04\u7A0B", "Range")} ${tier.range} \u2022 ${tr("\u7DE9\u901F", "Slow")} ${slow}%`;
  }
  if (towerId === "thunder" && tier.chainCount) {
    return `${tr("\u50B7\u5BB3", "Damage")} ${tier.damage} \u2022 ${tr("\u9593\u9694", "Cooldown")} ${tier.cooldown.toFixed(2)}s \u2022 ${tr("\u5C04\u7A0B", "Range")} ${tier.range} \u2022 ${tier.chainCount} ${tr("\u9023\u96F7", "chain hits")}`;
  }
  return `${tr("\u50B7\u5BB3", "Damage")} ${tier.damage} \u2022 ${tr("\u9593\u9694", "Cooldown")} ${tier.cooldown.toFixed(2)}s \u2022 ${tr("\u5C04\u7A0B", "Range")} ${tier.range}`;
}
var HudController = class {
  constructor(game, audio, camera) {
    __publicField(this, "game");
    __publicField(this, "audio");
    __publicField(this, "camera");
    __publicField(this, "elStageName", document.getElementById("hud-stage-name"));
    __publicField(this, "elGold", document.getElementById("hud-gold"));
    __publicField(this, "elHp", document.getElementById("hud-hp"));
    __publicField(this, "elWave", document.getElementById("hud-wave"));
    __publicField(this, "elWavePreview", document.getElementById("hud-wave-preview"));
    __publicField(this, "elHint", document.getElementById("hud-hint"));
    __publicField(this, "uiLayer", document.getElementById("ui-layer"));
    __publicField(this, "preview", document.getElementById("battle-preview"));
    __publicField(this, "previewTitle", document.getElementById("preview-title"));
    __publicField(this, "previewTerrain", document.getElementById("preview-terrain"));
    __publicField(this, "previewThreat", document.getElementById("preview-threat"));
    __publicField(this, "previewBoss", document.getElementById("preview-boss"));
    __publicField(this, "btnDeploy", document.getElementById("btn-deploy"));
    __publicField(this, "btnPreviewBack", document.getElementById("btn-preview-back"));
    __publicField(this, "waveStatus", document.getElementById("wave-status"));
    __publicField(this, "waveStatusCopy", document.getElementById("wave-status-copy"));
    __publicField(this, "waveCountdown", document.getElementById("wave-countdown"));
    __publicField(this, "waveTimeline", document.getElementById("wave-timeline"));
    __publicField(this, "btnSpeed", document.getElementById("btn-speed"));
    __publicField(this, "btnCallWave", document.getElementById("btn-call-wave"));
    __publicField(this, "btnBeacon", document.getElementById("btn-beacon"));
    __publicField(this, "endStars", document.getElementById("end-stars"));
    __publicField(this, "towerStatsLine");
    __publicField(this, "btnPause", document.getElementById("btn-pause"));
    __publicField(this, "btnGuide", document.getElementById("btn-guide"));
    __publicField(this, "btnStageSelect", document.getElementById("btn-stage-select"));
    __publicField(this, "btnLowFx", document.getElementById("btn-low-fx"));
    __publicField(this, "btnMute", document.getElementById("btn-mute"));
    __publicField(this, "bossBar", document.getElementById("boss-bar"));
    __publicField(this, "bossNameEl", document.getElementById("boss-name"));
    __publicField(this, "bossPhaseEl", document.getElementById("boss-phase"));
    __publicField(this, "bossFillEl", document.getElementById("boss-fill"));
    __publicField(this, "socketMenu", document.getElementById("socket-menu"));
    __publicField(this, "screenTitle", document.getElementById("screen-title"));
    __publicField(this, "screenStages", document.getElementById("screen-stages"));
    __publicField(this, "screenGuide", document.getElementById("screen-guide"));
    __publicField(this, "screenEnd", document.getElementById("screen-end"));
    __publicField(this, "titleStageGrid", document.getElementById("title-stage-grid"));
    __publicField(this, "modalStageGrid", document.getElementById("modal-stage-grid"));
    __publicField(this, "guideContent", document.getElementById("guide-content"));
    __publicField(this, "endTitle", document.getElementById("end-title"));
    __publicField(this, "endSubtitle", document.getElementById("end-subtitle"));
    __publicField(this, "endDesc", document.getElementById("end-desc"));
    __publicField(this, "endWave", document.getElementById("end-wave"));
    __publicField(this, "endKills", document.getElementById("end-kills"));
    __publicField(this, "endHp", document.getElementById("end-hp"));
    __publicField(this, "btnEndless", document.getElementById("btn-endless"));
    __publicField(this, "btnStartGame", document.getElementById("btn-start-game"));
    __publicField(this, "btnTitleGuide", document.getElementById("btn-title-guide"));
    __publicField(this, "btnCloseStages", document.getElementById("btn-close-stages"));
    __publicField(this, "btnCloseGuide", document.getElementById("btn-close-guide"));
    __publicField(this, "btnGuideTabTowers", document.getElementById("guide-tab-towers"));
    __publicField(this, "btnGuideTabEnemies", document.getElementById("guide-tab-enemies"));
    __publicField(this, "btnRestart", document.getElementById("btn-restart"));
    __publicField(this, "btnEndStages", document.getElementById("btn-end-stages"));
    __publicField(this, "lastSnap", null);
    __publicField(this, "lastMenuKey", "");
    __publicField(this, "lastStageCardsKey", "");
    __publicField(this, "lastWavePreviewKey", "");
    __publicField(this, "stageModalOpen", false);
    __publicField(this, "guideModalOpen", false);
    __publicField(this, "guideTab", "towers");
    this.game = game;
    this.audio = audio;
    this.camera = camera;
    this.btnStartGame.disabled = false;
    const renderStart = () => {
      this.btnStartGame.innerHTML = tr("\u9810\u89BD\u6230\u5834", "Preview battlefield") + ' <span aria-hidden="true">\u2197</span>';
    };
    renderStart();
    this.btnEndless.disabled = false;
    this.btnEndless.addEventListener("click", () => this.game.startEndless());
    this.btnTitleGuide.disabled = false;
    for (const el of [
      this.socketMenu,
      this.screenTitle,
      this.screenStages,
      this.screenGuide,
      this.screenEnd
    ]) {
      el.addEventListener("pointerdown", (e) => e.stopPropagation());
    }
    this.btnStartGame.addEventListener("click", (e) => {
      e.stopPropagation();
      this.stageModalOpen = false;
      this.guideModalOpen = false;
      this.screenStages.classList.remove("open");
      this.screenGuide.classList.remove("open");
      this.game.startGame();
    });
    this.btnTitleGuide.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.play("ui");
      this.openGuideModal();
    });
    this.btnGuide.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.play("ui");
      this.openGuideModal();
    });
    this.btnCloseGuide.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.play("ui");
      this.closeGuideModal();
    });
    this.btnGuideTabTowers.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.play("ui");
      this.guideTab = "towers";
      this.renderGuideContent();
    });
    this.btnGuideTabEnemies.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.play("ui");
      this.guideTab = "enemies";
      this.renderGuideContent();
    });
    this.btnDeploy.addEventListener("click", () => this.game.deploy());
    this.btnPreviewBack.addEventListener("click", () => this.game.returnToTitle());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && (this.guideModalOpen || this.stageModalOpen || ["victory", "gameover"].includes(this.game.screen))) {
        const dialog = this.guideModalOpen ? this.screenGuide : this.stageModalOpen ? this.screenStages : this.screenEnd;
        const items = Array.from(dialog.querySelectorAll("button:not([disabled])"));
        const index = items.indexOf(document.activeElement);
        if (items.length && (index === -1 || (e.shiftKey ? index === 0 : index === items.length - 1))) {
          e.preventDefault();
          items[e.shiftKey ? items.length - 1 : 0].focus();
        }
      }
      if (e.key !== "Escape") return;
      if (this.guideModalOpen) this.closeGuideModal();
      else if (this.stageModalOpen) this.closeStageModal();
      else if (this.game.screen === "preview") this.game.returnToTitle();
      else if (this.game.selectedSocketId !== null) this.game.selectSocket(null);
    });
    this.btnCallWave.addEventListener("click", (e) => {
      e.stopPropagation();
      this.game.callWaveEarly();
    });
    this.btnBeacon.addEventListener("click", (e) => {
      e.stopPropagation();
      this.game.lightBeacon();
    });
    this.btnSpeed.addEventListener("click", (e) => {
      e.stopPropagation();
      this.game.toggleSpeed();
    });
    this.btnPause.addEventListener("click", (e) => {
      e.stopPropagation();
      this.game.togglePause();
    });
    this.btnStageSelect.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.play("ui");
      this.openStageModal();
    });
    this.btnCloseStages.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.play("ui");
      this.closeStageModal();
    });
    this.btnLowFx.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.game.toggleLowFx();
    });
    this.btnMute.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    });
    this.btnRestart.addEventListener("click", (e) => {
      e.stopPropagation();
      this.lastMenuKey = "";
      this.stageModalOpen = false;
      this.screenStages.classList.remove("open");
      this.game.restart();
    });
    this.btnEndStages.addEventListener("click", (e) => {
      e.stopPropagation();
      this.audio.play("ui");
      this.openStageModal();
    });
    this.renderGuideContent();
    onLocaleChange(() => {
      renderStart();
      this.lastMenuKey = this.lastStageCardsKey = this.lastWavePreviewKey = "";
      this.renderGuideContent();
      if (this.lastSnap) this.render(this.game.getHudSnapshot());
    });
  }
  openStageModal() {
    this.guideModalOpen = false;
    this.screenGuide.classList.remove("open");
    this.stageModalOpen = true;
    this.game.menuPaused = true;
    this.screenStages.classList.add("open");
    if (this.lastSnap) {
      this.render(this.lastSnap);
    }
    this.btnCloseStages.focus();
  }
  closeStageModal() {
    this.stageModalOpen = false;
    this.game.menuPaused = this.guideModalOpen;
    this.screenStages.classList.remove("open");
    if (this.lastSnap) {
      this.render(this.lastSnap);
    }
    if (this.game.screen === "playing") this.btnStageSelect.focus();
    else if (this.game.screen === "victory" || this.game.screen === "gameover") this.btnEndStages.focus();
  }
  openGuideModal() {
    this.guideModalOpen = true;
    this.game.menuPaused = true;
    this.renderGuideContent();
    if (this.lastSnap) this.render(this.lastSnap);
    this.btnCloseGuide.focus();
  }
  closeGuideModal() {
    this.guideModalOpen = false;
    this.game.menuPaused = this.stageModalOpen;
    this.screenGuide.classList.remove("open");
    if (this.lastSnap) this.render(this.lastSnap);
    (this.game.screen === "title" ? this.btnTitleGuide : this.btnGuide).focus();
  }
  renderGuideContent() {
    this.btnGuideTabTowers.classList.toggle("btn-active", this.guideTab === "towers");
    this.btnGuideTabEnemies.classList.toggle("btn-active", this.guideTab === "enemies");
    this.guideContent.innerHTML = "";
    if (this.guideTab === "towers") {
      for (const tId of TOWER_ORDER) {
        const spec = TOWERS[tId];
        const t1 = spec.tiers[0];
        const card = document.createElement("div");
        card.className = "guide-card";
        card.innerHTML = `
          <div class="guide-card-head">
            <span class="tower-name ${tId}">${TOWER_PICTOGRAMS[tId]} ${localize(spec.title)}</span>
            <span class="guide-cost">${tr(`${t1.cost} \u91D1\u8D77`, `From ${t1.cost} gold`)}</span>
          </div>
          <div class="guide-tag">${localize(spec.counterTag)}</div>
          <div class="guide-desc">${localize(t1.desc)}</div>
        `;
        this.guideContent.appendChild(card);
      }
    } else {
      for (const role of ENEMY_ORDER) {
        const spec = ENEMIES[role];
        const card = document.createElement("div");
        card.className = "guide-card";
        card.innerHTML = `
          <div class="guide-card-head">
            <span class="guide-enemy-name">${localize(spec.name)}</span>
            <span class="guide-cost">${tr("\u751F\u547D", "HP")} ${spec.baseHp} \xB7 ${tr("\u8CDE\u91D1", "Bounty")} ${spec.gold}</span>
          </div>
          <div class="guide-tag">${localize(spec.shortTag)}</div>
          <div class="guide-desc">${localize(spec.guideDesc)}</div>
        `;
        this.guideContent.appendChild(card);
      }
    }
  }
  renderStageGrids(snap) {
    const key2 = `${snap.stageId}|${STAGE_ORDER.map((id) => `${Number(Boolean(snap.completedStages[id]))}:${snap.stageStars[id] ?? 0}`).join("|")}`;
    if (key2 === this.lastStageCardsKey && this.titleStageGrid.children.length > 0 && this.modalStageGrid.children.length > 0) {
      return;
    }
    this.lastStageCardsKey = key2;
    const buildCards = (container, enterPlayingOnClick) => {
      const oldScroll = container.scrollTop;
      container.innerHTML = "";
      for (const stageId of STAGE_ORDER) {
        const cfg = STAGES[stageId];
        const cleared = snap.completedStages[stageId];
        const selected = snap.stageId === stageId;
        const chapter = String(STAGE_ORDER.indexOf(stageId) + 1).padStart(2, "0");
        const card = document.createElement("button");
        card.type = "button";
        card.className = `stage-card${selected ? " selected" : ""}`;
        card.dataset.stageId = stageId;
        if (!enterPlayingOnClick) card.setAttribute("aria-pressed", String(selected));
        card.innerHTML = `
          <img class="stage-art" src="assets/ui/${stageId}.webp" alt="" width="512" height="768" draggable="false" ${STAGE_ORDER.indexOf(stageId) > 4 ? 'loading="lazy"' : ""}>
          <span class="stage-chapter">${tr(`\u7B2C ${chapter} \u5E55`, `Chapter ${chapter}`)}</span>
          ${snap.stageStars[stageId] ? `<span class="stage-badge stage-stars" aria-label="${tr("\u6700\u9AD8\u661F\u7D1A", "Best stars")} ${snap.stageStars[stageId]}/3">${"\u2605".repeat(snap.stageStars[stageId])}${"\u2606".repeat(3 - snap.stageStars[stageId])}</span>` : cleared ? `<span class="stage-badge">\u2713 ${tr("\u5DF2\u901A\u95DC", "Cleared")}</span>` : ""}
          <span class="stage-card-copy">
            <strong class="stage-card-title">${localize(cfg.title)}</strong>
            <span class="stage-card-meta">${cfg.waves.length} ${tr("\u6CE2", "waves")} \xB7 ${localize(STAGE_TERRAIN[stageId])}</span>
          </span>
        `;
        card.addEventListener("click", (e) => {
          e.stopPropagation();
          this.audio.unlock();
          this.lastMenuKey = "";
          this.lastStageCardsKey = "";
          if (enterPlayingOnClick) {
            this.stageModalOpen = false;
            this.game.menuPaused = false;
            this.screenStages.classList.remove("open");
            this.game.selectStage(stageId, true);
          } else {
            const keyboard = e.detail === 0;
            this.game.selectStage(stageId, false);
            if (keyboard) container.querySelector(`[data-stage-id="${stageId}"]`)?.focus();
          }
        });
        container.appendChild(card);
      }
      container.scrollTop = oldScroll;
    };
    buildCards(this.titleStageGrid, false);
    buildCards(this.modalStageGrid, true);
  }
  renderWavePreview(snap) {
    const previewKey = `${snap.stageId}|${snap.wave}|${snap.waveActive ? 1 : 0}|${snap.wavePreview}`;
    if (previewKey === this.lastWavePreviewKey) return;
    this.lastWavePreviewKey = previewKey;
    const laneHtml = (snap.waveLaneBadges ?? []).map(
      (b) => `<span class="lane-chip ${b.kind}">${LANE_PICTOGRAMS[b.kind] ?? ""}<span>${localize(b.label)}</span></span>`
    ).join("");
    const counterHtml = snap.waveCounterTower && snap.waveCounterLabel ? `<span class="counter-chip">${TOWER_PICTOGRAMS[snap.waveCounterTower]}<span>${tr("\u63A8\u85A6\uFF1A", "Tip: ")}${localize(snap.waveCounterLabel)}</span></span>` : "";
    if (snap.waveActive) {
      this.elWavePreview.innerHTML = `${laneHtml}<span class="wave-live-txt">${tr("\u6230\u9B25\u4E2D", "In combat")}</span>${counterHtml}`;
    } else {
      this.elWavePreview.innerHTML = `${laneHtml}<span class="wave-txt">${snap.wavePreviewEn ? tr(snap.wavePreview, snap.wavePreviewEn) : localize(snap.wavePreview)}</span>${counterHtml}`;
    }
  }
  render(snap) {
    const previousScreen = this.lastSnap?.screen;
    this.lastSnap = snap;
    const cfg = STAGES[snap.stageId];
    this.btnEndless.textContent = tr("\u7121\u76E1\u98A8\u96EA", "Endless Snow") + (snap.endlessBest > 0 ? tr(` \xB7 \u7D00\u9304 ${snap.endlessBest}`, ` \xB7 Best ${snap.endlessBest}`) : "");
    this.elStageName.textContent = snap.endless ? tr("\u7121\u76E1\u98A8\u96EA", "Endless Snow") : localize(snap.stageTitle);
    this.elGold.textContent = String(snap.gold);
    this.elHp.textContent = `${snap.coreHp}/${snap.maxCoreHp}`;
    this.elWave.textContent = snap.endless ? `${snap.wave}/\u221E` : `${snap.wave}/${snap.totalWaves}`;
    this.renderWavePreview(snap);
    const playing = snap.screen === "playing";
    const previewing = snap.screen === "preview";
    this.uiLayer.hidden = !playing;
    this.uiLayer.inert = !playing || this.stageModalOpen || this.guideModalOpen;
    this.preview.hidden = !previewing;
    this.preview.inert = !previewing;
    this.screenTitle.inert = snap.screen !== "title" || this.guideModalOpen;
    if (previewing) {
      this.previewTitle.textContent = snap.endless ? tr("\u7121\u76E1\u98A8\u96EA", "Endless Snow") : localize(cfg.title);
      this.previewTerrain.textContent = snap.endless ? tr("\u4E00\u95DC\u5B88\u5230\u5E95\u3002\u6BCF 5 \u6CE2\u8FCE\u6230\u971C\u5CA9\u5DE8\u50CF\u3002", "Hold one fortress for as long as you can. The Frost Colossus arrives every fifth wave.") : localize(cfg.summary);
      this.previewThreat.textContent = snap.endless ? tr(`\u6700\u9AD8\u62B5\u79A6\uFF1A${snap.endlessBest} \u6CE2`, `Best defended: ${snap.endlessBest} waves`) : `${tr("\u9996\u6CE2", "First wave")} \xB7 ${localize(cfg.waves[0].previewText)} | ${cfg.waves.length} ${tr("\u6CE2", "waves")}`;
      this.previewBoss.hidden = snap.endless || !cfg.bossName;
      const bossTip = cfg.bossAbility === "armor" ? "\u8B77\u7532 \xB7 \u66DC\u967D\uFF0F\u65CB\u5203" : cfg.bossAbility === "swarm" ? "\u53EC\u7FA4 \xB7 \u93AE\u9B42\uFF0F\u7BC4\u570D\u653B\u64CA" : cfg.bossAbility === "haste" ? "\u885D\u92D2 \xB7 \u5FA1\u98A8\uFF0F\u93AE\u9B42" : "\u7D50\u76FE \xB7 \u7834\u9632\u5F8C\u96C6\u706B";
      this.previewBoss.textContent = cfg.bossName ? `${tr("\u9996\u9818", "Boss")} \xB7 ${localize(cfg.bossName)} | ${localize(bossTip)}` : "";
    }
    this.waveStatus.dataset.phase = snap.paused ? "paused" : snap.waveActive ? "combat" : "prep";
    const waveCopy = snap.paused ? tr("\u6230\u5C40\u66AB\u505C", "Paused") : snap.waveActive ? tr(`\u7B2C ${snap.wave} \u6CE2\u4F86\u8972`, `Wave ${snap.wave} incoming`) : snap.wave === 1 ? tr("\u958B\u6230\u5012\u6578", "First wave in") : tr("\u4E0B\u6CE2\u5012\u6578", "Next wave in");
    if (this.waveStatusCopy.textContent !== waveCopy) this.waveStatusCopy.textContent = waveCopy;
    this.waveCountdown.textContent = snap.waveActive ? "" : tr(`${Math.ceil(snap.prepRemaining)} \u79D2`, `${Math.ceil(snap.prepRemaining)}s`);
    this.waveTimeline.style.transform = `scaleX(${snap.prepDuration > 0 ? snap.prepRemaining / snap.prepDuration : 0})`;
    this.btnSpeed.textContent = `${snap.speed}\xD7`;
    this.btnSpeed.classList.toggle("btn-active", snap.speed > 1);
    this.btnCallWave.hidden = !playing || snap.waveActive || snap.prepRemaining <= 0;
    this.btnCallWave.disabled = snap.paused;
    this.btnCallWave.textContent = tr("\u63D0\u524D\u8FCE\u6230", "Call wave") + (snap.callBonus > 0 ? ` +${snap.callBonus}\u25C8` : "");
    this.btnBeacon.hidden = !playing;
    this.btnBeacon.disabled = snap.paused || !snap.waveActive || snap.beaconCooldown > 0;
    this.btnBeacon.classList.toggle("is-lit", snap.beaconRemaining > 0);
    this.btnBeacon.textContent = snap.beaconRemaining > 0 ? tr(`\u70FD\u706B ${Math.ceil(snap.beaconRemaining)}\u79D2`, `Beacon ${Math.ceil(snap.beaconRemaining)}s`) : snap.beaconCooldown > 0 ? tr(`\u56DE\u6C23 ${Math.ceil(snap.beaconCooldown)}\u79D2`, `Beacon \xB7 ${Math.ceil(snap.beaconCooldown)}s`) : tr("\u9EDE\u70FD\u706B", "Light beacon");
    this.btnBeacon.title = tr(`\u5168\u5834\u653B\u64CA\u5854\u653B\u901F +${BEACON_RATE * 100}%\uFF1B\u53EA\u5728\u6230\u9B25\u6642\u8A08\u6642`, `+${BEACON_RATE * 100}% attack speed for all attack towers; timers run during battles`);
    this.btnBeacon.setAttribute("aria-label", this.btnBeacon.textContent + " \xB7 " + this.btnBeacon.title);
    this.btnPause.textContent = snap.paused ? tr("\u7E7C\u7E8C", "Resume") : tr("\u66AB\u505C", "Pause");
    this.btnPause.classList.toggle("btn-active", snap.paused);
    this.btnLowFx.textContent = snap.lowFx ? tr("\u4F4E\u7279\u6548", "Low FX") : tr("\u7279\u6548", "FX");
    this.btnLowFx.classList.toggle("btn-active", snap.lowFx);
    this.btnLowFx.setAttribute("aria-pressed", String(snap.lowFx));
    if (snap.boss && snap.boss.active) {
      this.bossBar.classList.add("visible");
      this.bossNameEl.textContent = localize(snap.boss.name);
      const pct = Math.max(0, Math.min(100, snap.boss.hp / snap.boss.maxHp * 100));
      this.bossFillEl.style.width = `${pct}%`;
      const pInfo = BOSS_PHASE_LABELS[snap.boss.phase];
      this.bossPhaseEl.textContent = localize(snap.boss.ability ? BOSS_ABILITY_LABELS[snap.boss.ability][snap.boss.phase] : pInfo.text);
      this.bossPhaseEl.className = `boss-phase-badge ${pInfo.cls}`;
    } else {
      this.bossBar.classList.remove("visible");
    }
    const hideHintForMobileMenu = window.innerWidth <= 640 && snap.selectedSocketId !== null;
    this.elHint.style.display = snap.screen === "playing" && !hideHintForMobileMenu ? "" : "none";
    if (snap.paused) {
      this.elHint.textContent = tr("\u904A\u6232\u5DF2\u66AB\u505C \u2014 \u53EF\u96A8\u6642\u5EFA\u9020\u3001\u5347\u7D1A\u6216\u9EDE\u64CA\u7E7C\u7E8C", "Paused. You can build, upgrade or resume.");
    } else if (snap.waveActive) {
      this.elHint.textContent = tr(`\u7B2C ${snap.wave} \u6CE2\u4F86\u8972\uFF01\u9EDE\u64CA\u7BC9\u53F0\u53EF\u96A8\u6642\u589E\u63F4\u6216\u5347\u7D1A`, `Wave ${snap.wave} is here! Select a platform to reinforce or upgrade.`);
    } else if (snap.stageId === "plum_pass" && snap.wave === 3 && !snap.waveActive) {
      this.elHint.textContent = tr("\u26A0\uFE0F \u8B66\u6212\uFF1A\u7B2C 3 \u6CE2\u300C\u897F\u5CFD\u4F0F\u9053\u300D\u5373\u5C07\u958B\u555F\uFF01\u8ACB\u5148\u65BC\u5DE6\u4E0B\u897F\u5CFD\u7BC9\u53F0\u914D\u7F6E\u9632\u7DDA", "Warning: Wave 3 opens the west ravine. Prepare the platforms at lower left.");
    } else {
      this.elHint.textContent = localize(cfg.readyHint);
    }
    this.renderStageGrids(snap);
    this.screenTitle.classList.toggle("open", snap.screen === "title");
    this.screenGuide.classList.toggle("open", this.guideModalOpen);
    if (snap.screen === "title") {
      this.stageModalOpen = false;
      this.screenStages.classList.remove("open");
    } else {
      this.screenStages.classList.toggle("open", this.stageModalOpen);
    }
    if ((snap.screen === "victory" || snap.screen === "gameover") && !this.stageModalOpen && !this.guideModalOpen) {
      this.screenEnd.classList.add("open");
      this.socketMenu.classList.remove("open");
      if (snap.endless) {
        this.endTitle.textContent = tr("\u98A8\u96EA\u672A\u6B47", "The Snow Never Ends");
        this.endSubtitle.textContent = "ENDLESS SNOW";
        this.endDesc.textContent = tr(`\u6700\u9AD8\u62B5\u79A6\uFF1A${snap.endlessBest} \u6CE2`, `Best defended: ${snap.endlessBest} waves`);
      } else if (snap.screen === "victory") {
        this.endTitle.textContent = localize(cfg.victoryTitle);
        this.endSubtitle.textContent = cfg.victorySubtitle;
        this.endDesc.textContent = localize(cfg.victoryDesc);
      } else {
        this.endTitle.textContent = localize(cfg.defeatTitle);
        this.endSubtitle.textContent = cfg.defeatSubtitle;
        this.endDesc.textContent = localize(cfg.defeatDesc);
      }
      this.endStars.hidden = snap.endless || snap.screen !== "victory";
      if (!this.endStars.hidden) {
        this.endStars.textContent = "\u2605".repeat(snap.runStars) + "\u2606".repeat(3 - snap.runStars);
        this.endStars.setAttribute("aria-label", tr(`\u8A55\u7D1A\uFF1A${snap.runStars}\uFF0F3 \u661F\u3002\u6EFF\u8840\u4E09\u661F\uFF0C\u516D\u6210\u8840\u6216\u4EE5\u4E0A\u5169\u661F\u3002`, `Rating: ${snap.runStars}/3 stars. Full health earns three stars, at least 60% earns two.`));
      }
      this.endWave.textContent = snap.endless ? String(snap.wavesDefended) : `${snap.wave}/${snap.totalWaves}`;
      this.endKills.textContent = String(snap.kills);
      this.endHp.textContent = String(snap.coreHp);
    } else {
      this.screenEnd.classList.remove("open");
    }
    this.renderSocketMenu(snap);
    if (previousScreen && previousScreen !== snap.screen) {
      const focusTarget = previewing ? this.btnDeploy : playing ? this.btnPause : snap.screen === "title" ? this.btnStartGame : this.btnRestart;
      focusTarget.focus({ preventScroll: true });
    }
  }
  updateAnchoredMenuPosition() {
    if (!this.lastSnap || this.lastSnap.selectedSocketId === null || this.lastSnap.screen !== "playing") {
      return;
    }
    const isNarrow = window.innerWidth <= 640;
    this.socketMenu.classList.toggle("mobile-dock", isNarrow);
    if (isNarrow) return;
    const sock = this.game.stageConfig.sockets[this.lastSnap.selectedSocketId];
    if (!sock) return;
    const pt = new THREE9.Vector3(sock.x, sock.y + 1, sock.z);
    pt.project(this.camera);
    const sx = (pt.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-pt.y * 0.5 + 0.5) * window.innerHeight;
    const menuW = this.socketMenu.offsetWidth || 336;
    const menuH = Math.min(this.socketMenu.offsetHeight || 340, window.innerHeight - 96);
    let left = sx + 22;
    if (left + menuW > window.innerWidth - 14) {
      left = sx - menuW - 22;
    }
    left = Math.max(12, Math.min(window.innerWidth - menuW - 12, left));
    let top = sy - menuH * 0.45;
    top = Math.max(72, Math.min(window.innerHeight - menuH - 14, top));
    this.socketMenu.style.left = `${Math.round(left)}px`;
    this.socketMenu.style.top = `${Math.round(top)}px`;
  }
  refreshTowerReadouts(t) {
    if (!this.towerStatsLine) return;
    const stats = this.game.getTowerStats(t);
    const bits = [
      t.towerId === "bell" ? tr(`\u9CF4\u9418 ${stats.attacksPerSecond.toFixed(2)}/\u79D2`, `Chimes ${stats.attacksPerSecond.toFixed(2)}/s`) : tr(`\u653B\u901F ${stats.attacksPerSecond.toFixed(2)}/\u79D2`, `Rate ${stats.attacksPerSecond.toFixed(2)}/s`),
      `DPS ${stats.dps.toFixed(1)}`,
      tr(`\u7D2F\u8A08\u50B7\u5BB3 ${Math.round(stats.damage)}`, `Damage dealt ${Math.round(stats.damage)}`)
    ];
    const out = bits.join(" \xB7 ");
    if (this.towerStatsLine.textContent !== out) this.towerStatsLine.textContent = out;
  }
  renderSocketMenu(snap) {
    if (snap.screen !== "playing" || snap.selectedSocketId === null || this.guideModalOpen || this.stageModalOpen) {
      this.socketMenu.classList.remove("open");
      this.lastMenuKey = "";
      return;
    }
    const socketId = snap.selectedSocketId;
    const built = this.game.getTowerAt(socketId);
    const buffed = Boolean(built && built.bellBuffTimer > 0);
    const key2 = `${snap.stageId}|${socketId}|${built ? `${built.towerId}_${built.level}_${built.evolution ?? ""}_${buffed ? 1 : 0}` : "empty"}|${snap.gold}`;
    if (key2 === this.lastMenuKey && this.socketMenu.classList.contains("open")) {
      if (built) this.refreshTowerReadouts(built);
      this.updateAnchoredMenuPosition();
      return;
    }
    this.lastMenuKey = key2;
    const sockDef = this.game.stageConfig.sockets[socketId];
    if (!sockDef) {
      this.socketMenu.classList.remove("open");
      return;
    }
    this.socketMenu.innerHTML = "";
    this.towerStatsLine = void 0;
    const header = document.createElement("div");
    header.className = "menu-header";
    const title = document.createElement("div");
    title.className = "menu-title";
    title.textContent = built ? `${built.evolution ? tr(EVOLUTIONS[built.evolution].zh, EVOLUTIONS[built.evolution].en) : localize(TOWERS[built.towerId].tiers[built.level - 1].name)} (Lv.${built.level})` : `${localize(sockDef.label)} \xB7 ${tr("\u5EFA\u9020\u9632\u79A6\u5854", "Build a tower")}`;
    const closeBtn = document.createElement("button");
    closeBtn.className = "menu-close";
    closeBtn.type = "button";
    closeBtn.textContent = "\xD7";
    closeBtn.setAttribute("aria-label", tr("\u95DC\u9589\u5854\u9078\u55AE", "Close tower menu"));
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.game.selectSocket(null);
    });
    header.append(title, closeBtn);
    this.socketMenu.appendChild(header);
    if (!built) {
      const cards = document.createElement("div");
      cards.className = "tower-cards";
      TOWER_ORDER.forEach((tId) => {
        const spec = TOWERS[tId];
        const t1 = spec.tiers[0];
        const card = document.createElement("button");
        card.type = "button";
        card.className = "tower-card";
        const cost = this.game.getBuildPrice(tId);
        card.disabled = snap.gold < cost;
        const statSummary = tId === "bell" ? `${tr("\u7BC4\u570D", "Radius")} ${t1.range} \u2022 ${tr("\u63D0\u901F", "Speed")} +${Math.round((t1.buffRatePct ?? 0.15) * 100)}% \u2022 ${tr("\u6301\u7E8C", "Duration")} ${t1.buffDuration}s` : tId === "blade" ? `${tr("\u5C04\u7A0B", "Range")} ${t1.range} \u2022 ${tr("\u50B7\u5BB3", "Damage")} ${t1.damage} \u2022 ${tr("\u7834\u7532", "Armor break")} +${Math.round((t1.armorBreak ?? 0.25) * 100)}%` : `${localize(spec.shortRole)} \u2022 ${tr("\u5C04\u7A0B", "Range")} ${t1.range}`;
        card.innerHTML = `
          <div class="tower-card-top">
            <span class="tower-name ${tId}"><span class="tower-symbol">${TOWER_PICTOGRAMS[tId]}</span>${localize(spec.title)}</span>
            <span class="tower-counter">${localize(spec.counterTag)}</span>
            <span class="tower-cost">${cost} ${tr("\u91D1", "gold")}</span>
          </div>
          <div class="tower-desc">${statSummary}</div>
          <div class="tower-desc">${localize(t1.desc)}</div>
          ${cost > t1.cost ? `<div class="tower-desc">${tr(`\u91CD\u8907\u9CF4\u9418\u8CBB +${cost - t1.cost}\uFF08\u62C6\u5854\u5514\u9000\uFF09`, `Extra chime +${cost - t1.cost} (non-refundable)`)}</div>` : ""}
        `;
        card.addEventListener("mouseenter", () => this.game.previewTowerRange(socketId, tId));
        card.addEventListener("focus", () => this.game.previewTowerRange(socketId, tId));
        card.addEventListener("click", (e) => {
          e.stopPropagation();
          this.game.buildTower(socketId, tId);
        });
        cards.appendChild(card);
      });
      this.socketMenu.appendChild(cards);
    } else {
      const spec = TOWERS[built.towerId];
      const curTier = this.game.getTowerTier(built);
      const choices = !built.evolution && built.level === 3 ? evolutionChoices(built.towerId) : [];
      const nextTier = built.level < 3 ? spec.tiers[built.level] : null;
      const refund = Math.round(built.investedGold * SELL_REFUND_RATE);
      const statsBox = document.createElement("div");
      statsBox.className = "upgrade-stats";
      statsBox.innerHTML = `
        <div>${tr("\u76EE\u524D\u6027\u80FD\uFF1A", "Current stats: ")}${formatTierStatsLine(built.towerId, curTier)}</div>
        ${buffed ? `<div style="margin-top:3px;color:#fcd34d;font-weight:700">\u{1F514} ${tr(`\u9CF4\u9418\u9F13\u821E\uFF1A\u653B\u901F +${Math.round(built.bellBuffPct * 100)}%`, `Bell buff: +${Math.round(built.bellBuffPct * 100)}% attack speed`)}</div>` : ""}
        <div style="margin-top:4px;color:#e2e8f0">${nextTier ? tr(`\u4E0B\u968E\u300C${localize(nextTier.name)}\u300D\uFF1A${localize(nextTier.desc)}`, `Next tier: ${localize(nextTier.name)}. ${localize(nextTier.desc)}`) : built.evolution ? tr(EVOLUTIONS[built.evolution].tipZh, EVOLUTIONS[built.evolution].tipEn) : choices.length ? tr("\u63C0\u4E00\u6B3E\u5C08\u7CBE", "Choose one evolution") : tr("\u5DF2\u9054\u6EFF\u7D1A", "Max tier")}</div>
      `;
      this.socketMenu.appendChild(statsBox);
      this.towerStatsLine = document.createElement("div");
      this.towerStatsLine.className = "tower-live-stats";
      this.towerStatsLine.title = tr("DPS \u4FC2\u55AE\u4E00\u76EE\u6A19\u57FA\u790E\u76F4\u63A5\u50B7\u5BB3\uFF1B\u7D2F\u8A08\u6703\u8A08\u5BE6\u969B\u50B7\u5BB3\uFF0C\u5305\u62EC\u7206\u70B8\u540C\u6BD2\u50B7\u3002", "DPS estimates base direct damage to one target; total counts actual damage, including splash and poison.");
      this.socketMenu.appendChild(this.towerStatsLine);
      this.refreshTowerReadouts(built);
      if (built.towerId !== "bell" && built.towerId !== "blade" && (built.towerId !== "frost" || built.evolution === "icebind")) {
        const label = document.createElement("label");
        label.className = "tower-target-mode";
        label.htmlFor = "tower-target-mode";
        label.append(tr("\u512A\u5148\u76EE\u6A19", "Aim first"));
        const select = document.createElement("select");
        select.id = "tower-target-mode";
        const labels = {
          front: tr("\u6700\u524D", "Front"),
          health: tr("\u6700\u9AD8\u8840", "Highest HP"),
          fast: tr("\u6700\u5FEB", "Fastest"),
          shield: tr("\u7834\u76FE", "Shielded"),
          auto: tr("\u5C08\u7CBE\u81EA\u52D5", "Specialist auto")
        };
        if (built.towerId === "solar" || built.towerId === "arcane") select.add(new Option(labels.auto, "auto"));
        for (const mode of TARGET_MODES) select.add(new Option(labels[mode], mode));
        select.value = built.targetMode;
        select.title = tr("\u7834\u76FE\u6703\u5148\u7784\u6E96\u672A\u7834\u7532\u5605\u76FE\u5175\uFF1B\u5514\u6703\u6539\u8B8A\u5854\u5605\u50B7\u5BB3\u3002", "Shielded prioritizes intact armor; it does not change the tower\u2019s damage.");
        select.addEventListener("change", () => this.game.setTargetMode(socketId, select.value));
        label.append(select);
        this.socketMenu.appendChild(label);
      }
      if (choices.length) {
        const options = document.createElement("div");
        options.className = "tower-cards evolution-choices";
        for (const choice of choices) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "tower-card";
          btn.dataset.evolution = choice.id;
          btn.disabled = snap.gold < choice.cost;
          btn.innerHTML = `<div class="tower-card-top"><span class="tower-name">${tr(choice.zh, choice.en)}</span><span class="tower-cost">${choice.cost} ${tr("\u91D1", "gold")}</span></div><div class="tower-desc">${tr(choice.tipZh, choice.tipEn)}</div>`;
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            this.game.evolveTower(socketId, choice.id);
          });
          options.appendChild(btn);
        }
        this.socketMenu.appendChild(options);
      }
      const actions = document.createElement("div");
      actions.className = "menu-actions";
      const upgBtn = document.createElement("button");
      upgBtn.type = "button";
      upgBtn.className = "btn btn-primary";
      if (nextTier) {
        upgBtn.disabled = snap.gold < nextTier.cost;
        upgBtn.textContent = tr(`\u5347\u7D1A (${nextTier.cost} \u91D1)`, `Upgrade (${nextTier.cost} gold)`);
        upgBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.game.upgradeTower(socketId);
        });
      } else {
        upgBtn.disabled = true;
        upgBtn.textContent = tr("\u5DF2\u9054\u6EFF\u7D1A", "Max tier");
      }
      const sellBtn = document.createElement("button");
      sellBtn.type = "button";
      sellBtn.className = "btn btn-sell";
      sellBtn.textContent = tr(`\u62C6\u8CE3 +${refund}`, `Sell +${refund}`);
      sellBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.game.sellTower(socketId);
      });
      if (nextTier || !choices.length && !built.evolution) actions.appendChild(upgBtn);
      actions.appendChild(sellBtn);
      this.socketMenu.appendChild(actions);
    }
    this.socketMenu.classList.add("open");
    this.updateAnchoredMenuPosition();
  }
};

// src/platform.ts
var memoryStore = /* @__PURE__ */ new Map();
var STORAGE_PREFIX = "lantern_bastion_";
async function saveRecord(key2, value) {
  memoryStore.set(key2, value);
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key2}`, JSON.stringify(value));
  } catch {
  }
  if (window.pillowfort?.storage) {
    try {
      await window.pillowfort.storage.set(key2, value);
    } catch {
    }
  }
}
async function loadRecord(key2, fallback) {
  if (window.pillowfort?.storage) {
    try {
      const res = await Promise.race([
        window.pillowfort.storage.get(key2, fallback),
        new Promise((resolve) => setTimeout(() => resolve(fallback), 350))
      ]);
      if (res !== null && res !== void 0) {
        return res;
      }
    } catch {
    }
  }
  if (memoryStore.has(key2)) {
    return memoryStore.get(key2);
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key2}`);
    if (raw) return JSON.parse(raw);
  } catch {
  }
  return fallback;
}
var DEFAULT_COMPLETED_STAGES = Object.fromEntries(STAGE_ORDER.map((id) => [id, false]));
async function loadCompletedStages() {
  const old = await loadRecord("completed_stages", {});
  return Object.fromEntries(STAGE_ORDER.map((id) => [id, Boolean(old?.[id])]));
}
async function markStageCompleted(stageId) {
  const current = await loadCompletedStages();
  const next = {
    ...current,
    [stageId]: true
  };
  await saveRecord("completed_stages", next);
  return next;
}
var LOW_FX_PREF_KEY = "lantern_bastion_low_fx";
function loadLowFxPreference() {
  try {
    return window.localStorage.getItem(LOW_FX_PREF_KEY) === "1";
  } catch {
    return false;
  }
}
function saveLowFxPreference(enabled) {
  try {
    window.localStorage.setItem(LOW_FX_PREF_KEY, enabled ? "1" : "0");
  } catch {
  }
}

// src/main.ts
async function bootstrap() {
  const rootEl = document.getElementById("game-root");
  const canvas = document.getElementById("game-canvas");
  const initialLowFx = loadLowFxPreference();
  const renderer = new THREE10.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, initialLowFx ? 1 : 1.25));
  renderer.outputColorSpace = THREE10.SRGBColorSpace;
  renderer.toneMapping = THREE10.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = !initialLowFx;
  renderer.shadowMap.type = THREE10.PCFShadowMap;
  const scene = new THREE10.Scene();
  scene.background = new THREE10.Color(989742);
  const camera = new THREE10.PerspectiveCamera(36, 16 / 9, 0.5, 180);
  const initialStage = "snow_bastion";
  let activeStageConfig = STAGES[initialStage];
  const lookTarget = new THREE10.Vector3(
    activeStageConfig.cameraTarget.x,
    activeStageConfig.cameraTarget.y,
    activeStageConfig.cameraTarget.z
  );
  const baseCamOffset = new THREE10.Vector3(
    activeStageConfig.cameraOffset.x,
    activeStageConfig.cameraOffset.y,
    activeStageConfig.cameraOffset.z
  );
  let hud = null;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const previewOffset = new THREE10.Vector3();
  const previewTarget = new THREE10.Vector3();
  const worldUp = new THREE10.Vector3(0, 1, 0);
  let previewTime = 0;
  let wasPreview = false;
  let layoutZoom = 1;
  const applyLayout = () => {
    const w = Math.max(1, rootEl.clientWidth || window.innerWidth);
    const h = Math.max(1, rootEl.clientHeight || window.innerHeight);
    const aspect = w / h;
    camera.aspect = aspect;
    const zoomFactor = aspect < 1.28 ? Math.min(2.55, 1.28 / Math.max(0.45, aspect)) : 1;
    layoutZoom = zoomFactor;
    camera.position.copy(lookTarget).addScaledVector(baseCamOffset, zoomFactor);
    camera.lookAt(lookTarget);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    hud?.updateAnchoredMenuPosition();
  };
  applyLayout();
  window.addEventListener("resize", applyLayout);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    applyLayout();
  });
  const [assets, completedStages] = await Promise.all([
    loadAllAssets(),
    loadCompletedStages().catch(() => ({ ...DEFAULT_COMPLETED_STAGES })),
    document.fonts.ready.catch(() => void 0),
    loadRecord("best_wave", 0)
  ]);
  const audio = new AudioSystem();
  let lastSavedWave = 0;
  const game = new GameController(
    scene,
    camera,
    assets,
    audio,
    initialStage,
    completedStages,
    initialLowFx,
    (snap) => {
      const isPreview = snap.screen === "preview";
      if (wasPreview !== isPreview) {
        previewTime = 0;
        wasPreview = isPreview;
        applyLayout();
      }
      hud?.render(snap);
      if (!snap.endless && snap.waveActive && snap.wave > lastSavedWave) {
        lastSavedWave = snap.wave;
        void saveRecord("best_wave", lastSavedWave);
      }
    },
    (clearedStageId) => {
      void markStageCompleted(clearedStageId).then((updated) => {
        game.setCompletedStages(updated);
      });
    },
    (nextConfig) => {
      activeStageConfig = nextConfig;
      lookTarget.set(nextConfig.cameraTarget.x, nextConfig.cameraTarget.y, nextConfig.cameraTarget.z);
      baseCamOffset.set(nextConfig.cameraOffset.x, nextConfig.cameraOffset.y, nextConfig.cameraOffset.z);
      applyLayout();
    },
    (lowFxEnabled) => {
      renderer.shadowMap.enabled = !lowFxEnabled;
      renderer.shadowMap.needsUpdate = true;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowFxEnabled ? 1 : 1.25));
      applyLayout();
      saveLowFxPreference(lowFxEnabled);
    }
  );
  hud = new HudController(game, audio, camera);
  hud.render(game.getHudSnapshot());
  const raycaster = new THREE10.Raycaster();
  const pointerNdc = new THREE10.Vector2();
  const pickSocketId = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = (clientX - rect.left) / rect.width * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(game.world.socketHitMeshes, false);
    if (hits.length > 0) {
      const sid = hits[0].object.userData.socketId;
      return typeof sid === "number" ? sid : null;
    }
    return null;
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.target !== canvas) return;
    if (game.screen !== "playing") return;
    audio.unlock();
    const sid = pickSocketId(e.clientX, e.clientY);
    if (sid !== null) {
      audio.play("ui");
      game.selectSocket(sid);
    } else if (game.selectedSocketId !== null) {
      game.selectSocket(null);
    }
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.target !== canvas || game.screen !== "playing") return;
    if (game.selectedSocketId !== null) return;
    const sid = pickSocketId(e.clientX, e.clientY);
    if (sid !== null) {
      canvas.style.cursor = "pointer";
      const built = game.getTowerAt(sid);
      if (built) {
        game.showRangePreview(sid, game.getTowerTier(built).range, TOWERS[built.towerId].accentColor, void 0, built.towerId, game.selectedSocketId === sid);
      } else {
        game.previewTowerRange(sid, "arrow");
      }
    } else {
      canvas.style.cursor = "default";
      game.hideRangePreview();
    }
  });
  window.game = {
    state: {
      get stageId() {
        return game.stageId;
      },
      get screen() {
        return game.screen;
      },
      get score() {
        return game.kills * 100 + game.waveIndex * 250;
      },
      get lives() {
        return game.coreHp;
      },
      get gold() {
        return game.gold;
      },
      get endless() {
        return game.endless;
      },
      get endlessBest() {
        return game.endlessBest;
      },
      get wave() {
        return game.waveActive ? game.waveIndex + 1 : game.waveIndex;
      },
      get speed() {
        return game.speed;
      },
      get runStars() {
        return game.runStars;
      },
      get beaconCooldown() {
        return game.beaconCooldown;
      },
      get beaconRemaining() {
        return game.beaconRemaining;
      },
      get waveActive() {
        return game.waveActive;
      },
      get upcomingApproaches() {
        return game.getUpcomingApproaches();
      },
      get prepRemaining() {
        return game.waveClock.remaining;
      },
      get lowFx() {
        return game.lowFx;
      },
      get towersBuilt() {
        return game.getTowerCount();
      },
      get enemiesAlive() {
        return game.getEnemyCount();
      },
      get kills() {
        return game.kills;
      },
      get player() {
        return { ...activeStageConfig.corePos };
      }
    },
    sim(seconds) {
      const steps = Math.max(1, Math.round(seconds / 0.02));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        game.step(dt);
      }
    },
    pause() {
      game.paused = true;
      hud?.render(game.getHudSnapshot());
    },
    resume() {
      game.paused = false;
      hud?.render(game.getHudSnapshot());
    },
    startGame() {
      game.startGame();
    },
    selectStage(stageId) {
      hud?.closeStageModal();
      game.selectStage(stageId, true);
    },
    deploy() {
      game.deploy();
    },
    startEndless() {
      game.startEndless();
    },
    startWave() {
      game.startWave();
    },
    callWaveEarly() {
      return game.callWaveEarly();
    },
    setTargetMode(socketId, mode) {
      return game.setTargetMode(socketId, mode);
    },
    buildTower(socketId, towerId) {
      return game.buildTower(socketId, towerId);
    },
    upgradeTower(socketId) {
      return game.upgradeTower(socketId);
    },
    evolveTower(socketId, evolution) {
      return game.evolveTower(socketId, evolution);
    },
    sellTower(socketId) {
      return game.sellTower(socketId);
    },
    selectSocket(socketId) {
      game.selectSocket(socketId);
    },
    toggleLowFx() {
      return game.toggleLowFx();
    },
    restart() {
      game.restart();
    },
    getTowersInfo() {
      return game.getTowersInfo();
    },
    getEnemiesInfo() {
      return game.getEnemiesInfo();
    }
  };
  const timer = new THREE10.Timer();
  timer.connect(document);
  const loop = (time) => {
    requestAnimationFrame(loop);
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.25);
    if (game.screen === "preview") {
      previewTime += dt;
      const sweep = reduceMotion.matches || game.lowFx ? 0 : Math.sin(Math.min(1, previewTime / 8) * Math.PI / 2) * 0.14;
      previewOffset.copy(baseCamOffset).applyAxisAngle(worldUp, sweep);
      const previewZoom = camera.aspect < 1 ? Math.max(1.08, 0.51 / Math.max(0.3, camera.aspect)) : 0.9;
      camera.position.copy(lookTarget).addScaledVector(previewOffset, layoutZoom * previewZoom);
      previewTarget.copy(lookTarget);
      previewTarget.y -= camera.aspect < 1 ? 0.8 : 0.25;
      camera.lookAt(previewTarget);
    }
    game.step(dt);
    renderer.render(scene, camera);
  };
  requestAnimationFrame(loop);
}
initLocale();
void bootstrap().catch((error) => {
  console.error("Lantern Bastion could not start", error);
  const start = document.getElementById("btn-start-game");
  if (start) start.textContent = tr("\u672A\u80FD\u8F09\u5165\u6230\u5834", "Battlefield failed to load");
  const message = document.querySelector(".title-desc");
  if (message) message.textContent = tr("\u8ACB\u78BA\u8A8D\u700F\u89BD\u5668\u652F\u63F4 WebGL 2\uFF0C\u7136\u5F8C\u91CD\u65B0\u6574\u7406\u3002", "Check that your browser supports WebGL 2, then reload.");
});
/*! Bundled license information:

howler/dist/howler.js:
  (*!
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
  (*!
   *  Spatial Plugin - Adds support for stereo and 3D audio where Web Audio is supported.
   *  
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
*/
