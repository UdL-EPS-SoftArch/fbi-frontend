Feature: Log out
  In order to keep my information safe on a shared device
  As a logged-in user
  I want to log out and leave nothing of my session behind

  Scenario: Logging out removes every copy of the credentials and shows the home page as a visitor
    Given I am logged in as a student
    And a copy of the credentials is kept in local storage
    When I log out
    Then I should be on "/"
    And I should be shown as a visitor
    And the stored credentials should be cleared
    And no copy of the credentials should be left in local storage

  Scenario: Pressing Back after logging out does not show a private page
    Given I am logged in as a student
    When I visit "/me/history"
    And I log out
    And I press the browser Back button
    Then I should be on "/login?returnTo=%2Fme%2Fhistory"

  Scenario: Private pages are never stored by the browser
    Given I am logged in as a student
    Then these pages should be answered with "no-store":
      | /me/history  |
      | /my-tests    |
      | /me/badges   |
      | /my-tests/new |

  Scenario: A page restored from the browser's memory is loaded again
    Given I am logged in as a student
    When I visit "/me/history"
    And the browser restores the page from its memory
    Then the page should be loaded again

  Scenario: On a phone the logout is in the menu
    Given I am logged in as a student
    And I use a phone screen
    When I open the main page
    And I open the menu with the keyboard
    And I log out
    Then I should be on "/"
    And the stored credentials should be cleared

  Scenario: Logging out during a test keeps the attempt in progress
    Given a published official test with 5 questions
    And I am logged in as a student
    And the student has started the test
    When I choose "Mercury"
    Then I should see the answer status "Saved"
    When I log out
    And I am logged in as a student
    And I visit "/me/history"
    Then the "In progress" section should list the test with "Continue" opening its take page
    And the server should have "Mercury" as the only answer to question 1
