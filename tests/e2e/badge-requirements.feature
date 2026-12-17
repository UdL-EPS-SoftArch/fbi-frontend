Feature: Badge requirements and progress
  In order to know what to aim for
  As a student
  I want to see what each badge requires and how close I am

  Scenario Outline: A badge I haven't earned shows its requirement and my progress
    Given an active badge that requires <value> of "<type>"
    And I am logged in as a student
    When I visit "/me/badges"
    And I open the badges tab "All badges"
    Then I should be on "/me/badges/all"
    And that badge should show "<requirement>" and my progress out of <value>

    Examples:
      | type                     | value | requirement                              |
      | OFFICIAL_TESTS_COMPLETED | 500   | Complete 500 official tests              |
      | PERFECT_SCORES           | 1     | Get a perfect score in 1 official test   |
      | OFFICIAL_SCORE_TOTAL     | 90000 | Score 90000 points in official tests     |

  Scenario: A badge I have earned is marked as earned
    Given the student has earned a new badge
    And I am logged in as a student
    When I visit "/me/badges/all"
    Then the new badge should be marked "Earned"

  Scenario: An administrator sees the requirements without progress
    Given an active badge that requires 500 of "OFFICIAL_TESTS_COMPLETED"
    And I am logged in as an administrator
    When I visit "/me/badges/all"
    Then that badge should show "Complete 500 official tests" without progress

  Scenario: All badges fits on a phone
    Given an active badge that requires 500 of "OFFICIAL_TESTS_COMPLETED"
    And I use a phone screen
    And I am logged in as a student
    When I visit "/me/badges/all"
    Then the page should not scroll horizontally
