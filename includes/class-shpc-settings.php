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
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue' ) );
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
				'before_section' => '<div id="' . esc_attr( self::SECTION ) . '" class="shpc-settings">',
				'after_section'  => '</div>',
			)
		);

		$fields = array(
			'paste'  => array(
				'label'   => __( 'Pasted from Word or Google Docs', 'shrikant-hindi-paste-converter' ),
				'choices' => array(
					'convert' => array(
						__( 'Convert at once', 'shrikant-hindi-paste-converter' ),
						__( 'The Kruti Dev parts become Unicode Hindi as you paste; English stays. A notice offers Undo.', 'shrikant-hindi-paste-converter' ),
						__( 'Recommended', 'shrikant-hindi-paste-converter' ),
					),
					'ask'     => array(
						__( 'Ask first', 'shrikant-hindi-paste-converter' ),
						__( 'The text is pasted as it is, and a card asks before anything changes.', 'shrikant-hindi-paste-converter' ),
					),
					'off'     => array(
						__( 'Do nothing', 'shrikant-hindi-paste-converter' ),
						__( 'Paste works as if the plugin were not there. The toolbar buttons still work.', 'shrikant-hindi-paste-converter' ),
					),
				),
			),
			'plain'  => array(
				'label'   => __( 'Text without a font name', 'shrikant-hindi-paste-converter' ),
				'note'    => __( 'WhatsApp, Notepad', 'shrikant-hindi-paste-converter' ),
				'choices' => array(
					'ask' => array(
						__( 'Ask when it looks like Kruti Dev', 'shrikant-hindi-paste-converter' ),
						__( 'Such text has no font name, so the plugin recognises Kruti Dev by its letters and asks before converting.', 'shrikant-hindi-paste-converter' ),
						__( 'Recommended', 'shrikant-hindi-paste-converter' ),
					),
					'off' => array(
						__( 'Do nothing', 'shrikant-hindi-paste-converter' ),
						__( 'Convert such text by hand with the toolbar ▾ menu.', 'shrikant-hindi-paste-converter' ),
					),
				),
			),
			'digits' => array(
				'label'   => __( 'Digits', 'shrikant-hindi-paste-converter' ),
				'inline'  => true,
				'choices' => array(
					'keep'       => array( __( 'Keep 0–9', 'shrikant-hindi-paste-converter' ), '', '', 'अगले 48 घंटे' ),
					'devanagari' => array( __( 'Hindi digits ०–९', 'shrikant-hindi-paste-converter' ), '', '', 'अगले ४८ घंटे' ),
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
					'inline'  => ! empty( $field['inline'] ),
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
		echo '<fieldset class="shpc-choices' . ( $args['inline'] ? ' shpc-choices--inline' : '' ) . '"><legend class="screen-reader-text"><span>' . esc_html( $args['label'] ) . '</span></legend>';
		foreach ( $args['choices'] as $value => $choice ) {
			$choice = array_pad( (array) $choice, 4, '' );
			echo '<label class="shpc-choice">';
			printf(
				'<input type="radio" name="%1$s" value="%2$s"%3$s>',
				esc_attr( SHPC_Plugin::OPTION . '[' . $key . ']' ),
				esc_attr( $value ),
				checked( $current[ $key ], $value, false )
			);
			echo '<span class="shpc-choice__body"><span class="shpc-choice__title">' . esc_html( $choice[0] );
			if ( $choice[2] ) {
				echo ' <span class="shpc-choice__badge">' . esc_html( $choice[2] ) . '</span>';
			}
			echo '</span>';
			if ( $choice[1] ) {
				echo '<span class="shpc-choice__desc">' . esc_html( $choice[1] ) . '</span>';
			}
			if ( $choice[3] ) {
				echo '<span class="shpc-choice__sample" lang="hi">' . esc_html( $choice[3] ) . '</span>';
			}
			echo '</span></label>';
		}
		echo '</fieldset>';
	}

	/**
	 * Who can use the converter (information only): the roles that can
	 * write posts on this site.
	 *
	 * @return void
	 */
	public static function who_field() {
		$roles = array();
		foreach ( wp_roles()->roles as $role ) {
			if ( ! empty( $role['capabilities']['edit_posts'] ) ) {
				$roles[] = translate_user_role( $role['name'] );
			}
		}
		echo '<p>' . esc_html__( 'Everyone who can write posts (Contributor and up).', 'shrikant-hindi-paste-converter' ) . '</p>';
		if ( $roles ) {
			echo '<ul class="shpc-roles">';
			foreach ( $roles as $name ) {
				echo '<li>' . esc_html( $name ) . '</li>';
			}
			echo '</ul>';
		}
		echo '<p class="description">' . esc_html__( 'Only administrators can change these settings.', 'shrikant-hindi-paste-converter' ) . '</p>';
	}

	/**
	 * Styles for the section, on the Writing page only.
	 *
	 * @param string $hook_suffix Current admin page.
	 * @return void
	 */
	public static function enqueue( $hook_suffix ) {
		if ( 'options-writing.php' === $hook_suffix ) {
			wp_enqueue_style( SHPC_Plugin::STYLE_HANDLE, SHPC_URL . 'assets/css/common.css', array(), SHPC_VERSION );
		}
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
