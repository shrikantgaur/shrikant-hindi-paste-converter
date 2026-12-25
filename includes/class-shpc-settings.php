<?php
/**
 * Settings: one section on Settings → Writing.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */

defined( 'ABSPATH' ) || exit;

/**
 * The "Hindi Paste Converter" section on the core Writing settings page.
 */
final class SHPC_Settings {

	/**
	 * Section id, also the anchor on the Writing page.
	 */
	const SECTION = 'shpc-settings';

	/**
	 * Hook into WordPress.
	 *
	 * @return void
	 */
	public static function init() {
		add_action( 'admin_init', array( __CLASS__, 'register' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( SHPC_FILE ), array( __CLASS__, 'action_links' ) );
	}

	/**
	 * Register the option, the section and its fields.
	 *
	 * @return void
	 */
	public static function register() {
		register_setting(
			'writing',
			SHPC_Plugin::OPTION,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( 'SHPC_Plugin', 'sanitize' ),
				'default'           => SHPC_Plugin::sanitize( array() ),
				'show_in_rest'      => false,
			)
		);

		add_settings_section(
			self::SECTION,
			__( 'Hindi Paste Converter', 'shrikant-hindi-paste-converter' ),
			array( __CLASS__, 'section_intro' ),
			'writing',
			array(
				'before_section' => '<div id="' . esc_attr( self::SECTION ) . '">',
				'after_section'  => '</div>',
			)
		);

		$fields = array(
			'paste'  => array(
				'label'   => __( 'Pasted from Word or Google Docs', 'shrikant-hindi-paste-converter' ),
				'choices' => array(
					'convert' => __( 'Convert at once, with Undo (recommended)', 'shrikant-hindi-paste-converter' ),
					'ask'     => __( 'Ask first', 'shrikant-hindi-paste-converter' ),
					'off'     => __( 'Do nothing', 'shrikant-hindi-paste-converter' ),
				),
			),
			'plain'  => array(
				'label'   => __( 'Text without a font name', 'shrikant-hindi-paste-converter' ),
				'note'    => __( 'WhatsApp, Notepad', 'shrikant-hindi-paste-converter' ),
				'choices' => array(
					'ask' => __( 'Ask when it looks like Kruti Dev', 'shrikant-hindi-paste-converter' ),
					'off' => __( 'Do nothing', 'shrikant-hindi-paste-converter' ),
				),
			),
			'digits' => array(
				'label'   => __( 'Digits', 'shrikant-hindi-paste-converter' ),
				'choices' => array(
					'keep'       => __( 'Keep 0–9', 'shrikant-hindi-paste-converter' ),
					'devanagari' => __( 'Hindi digits ०–९', 'shrikant-hindi-paste-converter' ),
				),
			),
		);
		foreach ( $fields as $key => $field ) {
			add_settings_field(
				'shpc_' . $key,
				esc_html( $field['label'] ) . ( isset( $field['note'] ) ? '<br><span class="description">' . esc_html( $field['note'] ) . '</span>' : '' ),
				array( __CLASS__, 'radio_field' ),
				'writing',
				self::SECTION,
				array(
					'key'     => $key,
					'label'   => $field['label'],
					'choices' => $field['choices'],
				)
			);
		}
		add_settings_field( 'shpc_who', __( 'Who can use the converter', 'shrikant-hindi-paste-converter' ), array( __CLASS__, 'who_field' ), 'writing', self::SECTION );
	}

	/**
	 * Text under the section title.
	 *
	 * @return void
	 */
	public static function section_intro() {
		printf(
			'<p>%s</p>',
			wp_kses(
				sprintf(
					/* translators: %s: link to Tools → Hindi Converter. */
					__( 'What happens when someone pastes Kruti Dev text in the editor. The converter itself is under %s.', 'shrikant-hindi-paste-converter' ),
					'<a href="' . esc_url( admin_url( 'tools.php?page=' . SHPC_Tools_Page::SLUG ) ) . '">' . esc_html__( 'Tools → Hindi Converter', 'shrikant-hindi-paste-converter' ) . '</a>'
				),
				array( 'a' => array( 'href' => true ) )
			)
		);
	}

	/**
	 * A group of radio buttons.
	 *
	 * @param array $args { key, label, choices }.
	 * @return void
	 */
	public static function radio_field( $args ) {
		$current = SHPC_Plugin::settings();
		$key     = $args['key'];
		echo '<fieldset><legend class="screen-reader-text"><span>' . esc_html( $args['label'] ) . '</span></legend>';
		foreach ( $args['choices'] as $value => $label ) {
			printf(
				'<label><input type="radio" name="%1$s" value="%2$s"%3$s> %4$s</label><br>',
				esc_attr( SHPC_Plugin::OPTION . '[' . $key . ']' ),
				esc_attr( $value ),
				checked( $current[ $key ], $value, false ),
				esc_html( $label )
			);
		}
		echo '</fieldset>';
	}

	/**
	 * Who can use the converter (information only).
	 *
	 * @return void
	 */
	public static function who_field() {
		echo '<p>' . esc_html__( 'Everyone who can write posts (Contributor and up).', 'shrikant-hindi-paste-converter' ) . '</p>';
	}

	/**
	 * "Settings" link on the Plugins screen.
	 *
	 * @param array $links Action links.
	 * @return array
	 */
	public static function action_links( $links ) {
		if ( current_user_can( 'manage_options' ) ) {
			array_unshift(
				$links,
				'<a href="' . esc_url( admin_url( 'options-writing.php#' . self::SECTION ) ) . '">' . esc_html__( 'Settings', 'shrikant-hindi-paste-converter' ) . '</a>'
			);
		}
		return $links;
	}
}
