Feature: Platform information pages
  In order to understand how the platform works and how my data is handled
  As a platform user
  I want to read the information pages linked from the footer

  Scenario Outline: The footer opens each information page
    When I visit "/"
    And I open "<page>" from the footer
    Then I should be on "<path>"
    And the page title should be "<page>"

    Examples:
      | page             | path              |
      | How It Works     | /how-it-works     |
      | Terms of Use     | /terms            |
      | Privacy Policy   | /privacy          |
      | Report a Problem | /report-a-problem |

  Scenario: How It Works explains the rules and links to the ranking criteria
    When I visit "/how-it-works"
    Then the section "Official and custom tests" should say:
      | Official tests |
      | Custom tests   |
    And the section "Scoring" should say:
      | exactly one correct answer |
      | no negative marking        |
    And the section "Leaderboards" should say:
      | Only your first submitted attempt at each official test counts |
    And the section "Badges" should say:
      | awarded automatically |
    And the link "ranking criteria" should lead to "/ranking-criteria"

  Scenario: A visitor is asked to log in to report a problem and comes back
    Given I am a visitor
    When I visit "/report-a-problem"
    Then the section "What happens next" should say:
      | reference number |
    And I should not see the link "Report a problem"
    When I click the link "Log in to report"
    Then I should be on "/login?returnTo=%2Freport-a-problem"
    When I enter "demo" and "password"
    Then I should be on "/report-a-problem"
    And the link "Report a problem" should lead to "/report-a-problem/new"
    And I should not see the link "Log in to report"

  Scenario Outline: The information pages fit on a phone
    Given I use a phone screen
    When I visit "<path>"
    Then the page should not scroll horizontally

    Examples:
      | path              |
      | /how-it-works     |
      | /terms            |
      | /privacy          |
      | /report-a-problem |
