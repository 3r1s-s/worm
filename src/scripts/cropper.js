/*
* cropper.js -- v0.1
* Copyright 2012 Oscar Key
* A simple image cropping library which uses pure Javascript and the <canvas> tag in order to crop images in the browser.
*/

/*
* This program is free software: you can redistribute it and/or modify
* it under the terms of the GNU General Public License as published by
* the Free Software Foundation, either version 3 of the License, or
* (at your option) any later version.
*
* This program is distributed in the hope that it will be useful,
* but WITHOUT ANY WARRANTY; without even the implied warranty of
* MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
* GNU General Public License for more details.
*
* You should have received a copy of the GNU General Public License
* along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

/* DRAWING STUFF */
let canvas;
let context;

let image;
let restoreImage;
let currentDimens = {};
let cropping = false;

const colors = {
	white: "#ffffff",
	black: "#000000",
	overlay: "rgba(0, 0, 0, 0.6)"
};

let overlay;

function draw() {
	context.clearRect(0, 0, canvas.width, canvas.height);

	if (image === undefined) {
		return;
	}

	var dimens = currentDimens;
	context.drawImage(image, dimens.offsetX, dimens.offsetY, dimens.width, dimens.height);

	if (cropping) {
		drawOverlay();

		const s = overlay.resizerSide;
		const handles = [
			{ x: overlay.x, y: overlay.y },
			{ x: overlay.x + overlay.width, y: overlay.y },
			{ x: overlay.x, y: overlay.y + overlay.height },
			{ x: overlay.x + overlay.width, y: overlay.y + overlay.height },
		];

		context.save();
		context.fillStyle = colors.black;
		context.strokeStyle = colors.white;
		handles.forEach(h => {
			context.fillRect(h.x - s / 2, h.y - s / 2, s, s);
			context.strokeRect(h.x - s / 2, h.y - s / 2, s, s);
		});
		context.restore();
	}
}

function drawOverlay() {
	context.save();

	context.fillStyle = colors.overlay;
	context.beginPath();

	context.moveTo(0, 0);
	context.lineTo(overlay.x, overlay.y);
	context.lineTo(overlay.x + overlay.width, overlay.y);
	context.lineTo(canvas.width, 0);

	context.moveTo(canvas.width, 0);
	context.lineTo(overlay.x + overlay.width, overlay.y);
	context.lineTo(overlay.x + overlay.width, overlay.y + overlay.height);
	context.lineTo(canvas.width, canvas.height);

	context.moveTo(canvas.width, canvas.height);
	context.lineTo(overlay.x + overlay.width, overlay.y + overlay.height);
	context.lineTo(overlay.x, overlay.y + overlay.height);
	context.lineTo(0, canvas.height);

	context.moveTo(0, canvas.height);
	context.lineTo(overlay.x, overlay.y + overlay.height);
	context.lineTo(overlay.x, overlay.y);
	context.lineTo(0, 0);

	context.fill();

	context.restore();
}

function setRatio(ratio) {
	overlay.ratioXY = ratio;
	overlay.height = Math.floor(overlay.width * ratio);
}

function getScaledImageDimensions(width, height) {
	// choose the dimension to scale to, depending on which is "more too big"
	var factor = 1;
	if ((canvas.width - width) < (canvas.height - height)) {
		// scale to width
		factor = canvas.width / width;
	} else {
		// scale to height
		factor = canvas.height / height;
	}
	// important "if,else" not "if,if" otherwise 1:1 images don't scale

	const scaledW = Math.floor(width * factor);
	const scaledH = Math.floor(height * factor);

	return {
		width: scaledW,
		height: scaledH,
		factor: factor,
		offsetX: Math.floor((canvas.width - scaledW) / 2),
		offsetY: Math.floor((canvas.height - scaledH) / 2),
	};
}

function getTouchPos(touchEvent) {
	var rect = canvas.getBoundingClientRect();
	var scaleX = canvas.width / rect.width;
	var scaleY = canvas.height / rect.height;

	return {
		x: (touchEvent.touches[0].clientX - rect.left) * scaleX,
		y: (touchEvent.touches[0].clientY - rect.top) * scaleY
	};
}

function getClickPos({ x, y }) {
	return {
		x: x - window.scrollX,
		y: y - window.scrollY
	}
}

function isInOverlay(x, y) {
	return x > overlay.x && x < (overlay.x + overlay.width) && y > overlay.y && y < (overlay.y + overlay.height);
}

function getHandleAt(x, y) {
	if (!overlay) return null;
	const s = overlay.resizerSide;
	const corners = [
		{ name: 'tl', hx: overlay.x, hy: overlay.y },
		{ name: 'tr', hx: overlay.x + overlay.width, hy: overlay.y },
		{ name: 'bl', hx: overlay.x, hy: overlay.y + overlay.height },
		{ name: 'br', hx: overlay.x + overlay.width, hy: overlay.y + overlay.height },
	];
	return corners.find(c => Math.abs(x - c.hx) < s && Math.abs(y - c.hy) < s) || null;
}

/* EVENT LISTENER STUFF */
var drag = {
	type: "", // options: "moveOverlay", "resizeOverlay"
	corner: 'br',
	inProgress: false,
	originalOverlayX: 0,
	originalOverlayY: 0,
	originalX: 0,
	originalY: 0,
	originalOverlayWidth: 0,
	originalOverlayHeight: 0
};

function initialCropOrMoveEvent({ x, y }) {
	const handle = cropping ? getHandleAt(x, y) : null;

	if (handle) {
		drag.type = "resizeOverlay";
		drag.corner = handle.name;
		drag.inProgress = true;
		drag.originalX = x;
		drag.originalY = y;
		drag.originalOverlayX = overlay.x;
		drag.originalOverlayY = overlay.y;
		drag.originalOverlayWidth = overlay.width;
		drag.originalOverlayHeight = overlay.height;
	} else if (isInOverlay(x, y)) {
		drag.type = "moveOverlay";
		drag.inProgress = true;
		drag.originalOverlayX = x - overlay.x;
		drag.originalOverlayY = y - overlay.y;
	}
}

function startCropOrMoveEvent({ x, y }) {
	const handle = cropping ? getHandleAt(x, y) : null;
	const diag1 = handle?.name === 'tl' || handle?.name === 'br';
	const diag2 = handle?.name === 'tr' || handle?.name === 'bl';
	const resizing = drag.inProgress && drag.type === "resizeOverlay";

	if (resizing) {
		canvas.style.cursor = (drag.corner === 'tl' || drag.corner === 'br') ? 'nwse-resize' : 'nesw-resize';
	} else if (handle) {
		canvas.style.cursor = diag1 ? 'nwse-resize' : 'nesw-resize';
	} else if (isInOverlay(x, y)) {
		canvas.style.cursor = 'move';
	} else {
		canvas.style.cursor = 'auto';
	}

	if (!drag.inProgress) {
		return;
	}

	if (drag.type === "moveOverlay") {
		overlay.x = x - drag.originalOverlayX;
		overlay.y = y - drag.originalOverlayY;

		// NEW: Image Boundaries instead of Canvas Boundaries
		const minX = currentDimens.offsetX;
		const minY = currentDimens.offsetY;
		const maxX = currentDimens.offsetX + currentDimens.width - overlay.width;
		const maxY = currentDimens.offsetY + currentDimens.height - overlay.height;

		if (overlay.x < minX) overlay.x = minX;
		else if (overlay.x > maxX) overlay.x = maxX;

		if (overlay.y < minY) overlay.y = minY;
		else if (overlay.y > maxY) overlay.y = maxY;

		draw();
	} else if (drag.type === "resizeOverlay") {
		const origRight = drag.originalOverlayX + drag.originalOverlayWidth;
		const origBottom = drag.originalOverlayY + drag.originalOverlayHeight;
		const ratio = overlay.ratioXY;
		const corner = drag.corner;

		// NEW: Image Boundaries for Resizing
		const imgMinX = currentDimens.offsetX;
		const imgMinY = currentDimens.offsetY;
		const imgMaxX = currentDimens.offsetX + currentDimens.width;
		const imgMaxY = currentDimens.offsetY + currentDimens.height;

		let newWidth, newHeight, newX, newY;

		if (corner === 'br') {
			newWidth = drag.originalOverlayWidth + (x - drag.originalX);
			newWidth = Math.max(10, Math.min(newWidth, imgMaxX - drag.originalOverlayX));
			newHeight = newWidth * ratio;
			if (drag.originalOverlayY + newHeight > imgMaxY) {
				newHeight = imgMaxY - drag.originalOverlayY;
				newWidth = newHeight / ratio;
			}
			newX = drag.originalOverlayX;
			newY = drag.originalOverlayY;
		} else if (corner === 'bl') {
			newWidth = drag.originalOverlayWidth - (x - drag.originalX);
			newWidth = Math.max(10, Math.min(newWidth, origRight - imgMinX));
			newHeight = newWidth * ratio;
			if (drag.originalOverlayY + newHeight > imgMaxY) {
				newHeight = imgMaxY - drag.originalOverlayY;
				newWidth = newHeight / ratio;
			}
			newX = origRight - newWidth;
			newY = drag.originalOverlayY;
		} else if (corner === 'tr') {
			newWidth = drag.originalOverlayWidth + (x - drag.originalX);
			newWidth = Math.max(10, Math.min(newWidth, imgMaxX - drag.originalOverlayX));
			newHeight = newWidth * ratio;
			if (origBottom - newHeight < imgMinY) {
				newHeight = origBottom - imgMinY;
				newWidth = newHeight / ratio;
			}
			newX = drag.originalOverlayX;
			newY = origBottom - newHeight;
		} else { // tl
			newWidth = drag.originalOverlayWidth - (x - drag.originalX);
			newWidth = Math.max(10, Math.min(newWidth, origRight - imgMinX));
			newHeight = newWidth * ratio;
			if (origBottom - newHeight < imgMinY) {
				newHeight = origBottom - imgMinY;
				newWidth = newHeight / ratio;
			}
			newX = origRight - newWidth;
			newY = origBottom - newHeight;
		}

		overlay.x = newX;
		overlay.y = newY;
		overlay.width = newWidth;
		overlay.height = newHeight;

		draw();
	}
}

function addEventListeners() {
	canvas.onmousedown = function (event) {
		var coords = canvas.getMouseCoords(event);
		initialCropOrMoveEvent(getClickPos(coords));
	};

	canvas.onmouseup = function (event) {
		drag.inProgress = false;
	};

	canvas.onmouseout = function (event) {
		drag.inProgress = false;
	};

	canvas.onmousemove = function (event) {
		var coords = canvas.getMouseCoords(event);
		startCropOrMoveEvent(getClickPos(coords));
	};

	canvas.addEventListener('touchstart', event => {
		initialCropOrMoveEvent(getTouchPos(event));
	});

	canvas.addEventListener('touchmove', event => {
		startCropOrMoveEvent(getTouchPos(event));
	});

	canvas.addEventListener('touchend', event => {
		drag.inProgress = false;
	});
}


/* CROPPING FUNCTIONS */
function cropImage(entire) {
	if (image === undefined) {
		return false;
	}

	if (!cropping) {
		entire = true;
	}

	var x = 0;
	var y = 0;
	var width = image.width;
	var height = image.height;

	if (!entire) {
		var factor = currentDimens.factor;
		x = Math.floor((overlay.x - currentDimens.offsetX) / factor);
		y = Math.floor((overlay.y - currentDimens.offsetY) / factor);
		width = Math.floor(overlay.width / factor);
		height = Math.floor(overlay.height / factor);

		if (x < 0) { x = 0; }
		if (x > image.width) { x = image.width; }
		if (y < 0) { y = 0; }
		if (y > image.height) { y = image.height; }

		if (x + width > image.width) { width = image.width - x; }
		if (y + height > image.height) { height = image.height - y; }
	}

	var cropCanvas = document.createElement("canvas");
	cropCanvas.setAttribute("width", width);
	cropCanvas.setAttribute("height", height);

	var cropContext = cropCanvas.getContext("2d");
	cropContext.drawImage(image, x, y, width, height, 0, 0, width, height);

	return cropCanvas;
}

/* function borrowed from http://stackoverflow.com/a/7261048/425197 */
function dataUrlToBlob(dataURI) {
	var byteString = atob(dataURI.split(',')[1]);
	var mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];

	var ab = new ArrayBuffer(byteString.length);
	var ia = new Uint8Array(ab);
	for (var i = 0; i < byteString.length; i++) {
		ia[i] = byteString.charCodeAt(i);
	}

	return new Blob([ia], { type: mimeString });
}

/* modify the canvas prototype to allow us to get x and y mouse coords from it */
HTMLCanvasElement.prototype.getMouseCoords = function (event) {
	var rect = this.getBoundingClientRect();
	var scaleX = this.width / rect.width;
	var scaleY = this.height / rect.height;

	return {
		x: (event.clientX - rect.left) * scaleX,
		y: (event.clientY - rect.top) * scaleY
	};
}


/* API */
export function showImage(src, onLoad) {
	cropping = false;
	image = new Image();
	image.onload = function () {
		currentDimens = getScaledImageDimensions(image.width, image.height);
		if (overlay) {
			const size = Math.min(currentDimens.width, currentDimens.height) * 0.8;
			overlay.width = Math.floor(size);
			overlay.height = Math.floor(size * overlay.ratioXY);
			overlay.x = Math.floor(currentDimens.offsetX + (currentDimens.width - overlay.width) / 2);
			overlay.y = Math.floor(currentDimens.offsetY + (currentDimens.height - overlay.height) / 2);
		}
		draw();
		onLoad?.();
	};
	image.src = src;
}

export function startCropping() {
	if (image === undefined) {
		return false;
	}

	restoreImage = new Image();
	restoreImage.src = image.src;

	cropping = true;
	draw();

	return true;
}

export function getCroppedImageSrc() {
	if (image) {
		var cropCanvas = cropImage(!cropping);
		var url = cropCanvas.toDataURL("image/png");

		if (cropping) {
			showImage(url);
		}

		cropping = false;
		return url;
	} else {
		return false;
	}
}

export function getCroppedImageBlob(type) {
	if (image) {
		var cropCanvas = cropImage(!cropping);
		var url = cropCanvas.toDataURL(type || "png");

		if (cropping) {
			showImage(url);
		}

		cropping = false;
		return dataUrlToBlob(url);
	} else {
		return false;
	}
}

export function start(newCanvas, ratio) {
	canvas = newCanvas;
	if (!canvas.getContext) {
		return;
	}
	context = canvas.getContext("2d");

	overlay = {
		x: 50,
		y: 50,
		width: 100,
		height: 100,
		resizerSide: 10,
		ratioXY: 1
	};

	if (ratio) {
		setRatio(ratio);
	}

	addEventListeners();
}

export function restore() {
	if (restoreImage === undefined) {
		return false;
	}

	cropping = false;
	showImage(restoreImage.src);
	return true;
}

export function updateRatio(ratio) {
	if (overlay) {
		setRatio(ratio);
		if (cropping) {
			draw();
		}
	}
}