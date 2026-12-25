/**
 * TinyMCE plugin "shpc" for the Classic Editor: the "क ▾" button and the
 * paste handling. The work is done in classic.js (window.shpcClassic).
 *
 * @package Shrikant_Hindi_Paste_Converter
 */
/* global tinymce */
( function () {
	'use strict';

	tinymce.PluginManager.add( 'shpc', function ( editor ) {
		if ( window.shpcClassic ) {
			window.shpcClassic.attach( editor );
		}
	} );
}() );
