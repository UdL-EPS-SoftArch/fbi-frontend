Feature: No secrets or private data in the browser
  In order that nobody can cheat by inspecting the page or the network tab
  As a student
  I want the client to never receive or keep data I should not see

  Scenario: Taking a test never receives which options are correct
    Given a published official test with a correct and a wrong option
    And I open the login page
    And I enter "demo" and "password"
    And I should see the user page for "demo"
    When I open its take page, recording what the browser receives
    Then I should see the question and both options
    And nothing the browser received should contain a correctness field

  Scenario: The credentials cookie is restricted and logout removes every copy
    Given I open the login page
    And I enter "demo" and "password"
    And I should see the user page for "demo"
    Then the credentials cookie should be secure and same-site strict
    Given a copy of the credentials is kept in local storage
    When I click the button "Log out"
    Then I should be shown as a visitor
    And the stored credentials should be cleared
    And no copy of the credentials should be left in local storage
