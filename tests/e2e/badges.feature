Feature: My badges
  In order to track my achievements
  As a student
  I want to see the badges I've earned

  Scenario: An earned badge shows its icon, name, description and date
    Given the student has earned a new badge
    And I am logged in as a student
    When I open "Badges" from the main navigation
    Then I should be on "/me/badges"
    And I should see the heading "My badges"
    And the new badge should be listed with its icon, description and the date it was earned

  Scenario: A badge deactivated after it was earned is still shown
    Given the student has earned a new badge
    And an administrator has deactivated that badge
    And I am logged in as a student
    When I visit "/me/badges"
    Then the new badge should be listed with its icon, description and the date it was earned

  Scenario: Without badges an empty state points to tests to take
    Given I am logged in as an administrator
    When I visit "/me/badges"
    Then I should see the empty state "No badges yet"
    And the empty state should link to "See all badges" at "/me/badges/all"

  Scenario: The badges page fits on a phone
    Given the student has earned a new badge
    And I use a phone screen
    And I am logged in as a student
    When I visit "/me/badges"
    Then the page should not scroll horizontally
