Feature: Retro Arcade design system
  In order to feel that I am using one product
  As a platform user
  I want every page to share the arcade look and to stay readable

  Scenario Outline: A page uses the arcade palette, fonts and pixel geometry
    When I visit "<page>"
    Then the page should use the dark arcade palette
    And headings and controls should use the pixel font
    And body text should use the terminal font
    And buttons, fields and cards should have square corners
    And all visible text should meet the AA contrast ratio

    Examples:
      | page            |
      | /login          |
      | /register        |

  Scenario: The main call to action has dark text on the accent colour
    When I visit "/"
    Then the link "Register" should have dark text on the accent colour

  Scenario: Reduced motion turns the decorative movement off
    Given I prefer reduced motion
    When I visit "/login"
    Then nothing on the page should be animated

  Scenario Outline: A phone screen never scrolls sideways
    Given I use a phone screen
    When I visit "<page>"
    Then the page should not scroll horizontally

    Examples:
      | page            |
      | /               |
      | /login          |
      | /register        |
      | /dev/components |
